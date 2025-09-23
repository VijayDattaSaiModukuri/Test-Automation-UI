import { Component, OnDestroy } from '@angular/core';
import * as XLSX from 'xlsx';
import { DataService, TestStep } from '../services/data.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-upload-test-cases',
  templateUrl: './upload-test-cases.component.html',
  styleUrls: ['./upload-test-cases.component.css']
})
export class UploadTestCasesComponent implements OnDestroy {
  uploadedFile: File | null = null;
  errorMessage = '';
  previewRows: any[] = [];
  previewHeaders: string[] = [];
  actions: string[] = [];
  allowedTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/json'
  ];
  maxSize = 5 * 1024 * 1024;

  constructor(private dataSvc: DataService, private router: Router) {}

  onFileSelected(event: any) {
    const file = event.target.files[0];
    this.handleFile(file);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer?.files.length) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  onDragOver(e: DragEvent) { e.preventDefault(); }

  handleFile(file: File) {
    if (!file) return;
    if (!this.allowedTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv|json)$/i)) {
      this.errorMessage = 'Invalid file type. Use .xlsx .xls .csv or .json';
      return;
    }
    if (file.size > this.maxSize) {
      this.errorMessage = 'File too large. Max 5MB';
      return;
    }
    this.uploadedFile = file;
    this.errorMessage = '';
    this.parseFile(file);
  }

  parseFile(file: File) {
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'json') {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        try {
          const jsonData = JSON.parse(e.target.result);
          const rows = Array.isArray(jsonData) ? jsonData : [jsonData];
          this.previewRows = rows;
          this.previewHeaders = Object.keys(rows[0] || {});
          this.dataSvc.setSteps(rows as TestStep[]);

          if (this.previewHeaders.some(h => h.toLowerCase() === 'action')) {
            const actionHeader = this.previewHeaders.find(h => h.toLowerCase() === 'action')!;
            this.actions = Array.from(
              new Set(this.previewRows.map(row => row[actionHeader]).filter((v: any) => v))
            );
          }
        } catch {
          this.errorMessage = 'Invalid JSON file format';
          this.previewRows = [];
          this.previewHeaders = [];
          this.actions = [];
        }
      };
      reader.readAsText(file);

    } else if (ext === 'csv' || ext === 'xls' || ext === 'xlsx') {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const data = e.target.result;
        let wb;
        try {
          wb = XLSX.read(data, { type: 'binary' });
        } catch {
          const arr = new Uint8Array(data);
          wb = XLSX.read(arr, { type: 'array' });
        }

        const firstSheet = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheet];
       const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true }) as any[][];

        if (raw.length) {
          let headerRowIndex = raw.findIndex(row =>
            row.some(cell => {
              const val = (cell || '').toString().trim().toLowerCase();
              return val === 'testcaseid' || val === 'stepid' || val === 'step' ||
                     val === 'action' || val === 'selector' || val === 'value' || val === 'format';
            })
          );
          if (headerRowIndex === -1) {
            headerRowIndex = raw.findIndex(row =>
              row.some(cell => (cell || '').toString().trim() !== '')
            );
          }
          if (headerRowIndex === -1) headerRowIndex = 0;

          this.previewHeaders = raw[headerRowIndex].map((h: any) => (h || '').toString().trim());

          this.previewRows = raw.slice(headerRowIndex + 1)
            .filter(r => r.some(cell => (cell || '').toString().trim() !== ''))
            .map((row: any[]) => {
              const obj: Record<string, any> = {};
              this.previewHeaders.forEach((h: string, i: number) => {
                obj[h] = row[i] ?? '';
              });
              return obj;
            });

          this.dataSvc.setSteps(this.previewRows as TestStep[]);

          if (this.previewHeaders.some(h => h.toLowerCase() === 'action')) {
            const actionHeader = this.previewHeaders.find(h => h.toLowerCase() === 'action')!;
            this.actions = Array.from(
              new Set(this.previewRows.map(row => row[actionHeader]).filter((v: any) => v))
            );
          }
        }
      };
      reader.readAsBinaryString(file);

    } else {
      this.errorMessage = 'Unsupported file type. Please upload Excel, CSV, or JSON.';
      this.previewRows = [];
      this.previewHeaders = [];
      this.actions = [];
    }
  }

  addNewRow(index: number) {
    if (!this.previewHeaders.length) return;

    const newRow: any = {};
    this.previewHeaders.forEach(header => {
      if (header.toLowerCase() === 'action') {
        newRow[header] = this.actions.length ? this.actions[0] : '';
      } else {
        newRow[header] = '';
      }
    });

    this.previewRows.splice(index + 1, 0, newRow);
    this.onCellEdit();
  }

  onCellEdit() {
    this.dataSvc.setSteps(this.previewRows as TestStep[]);
  }

  ngOnDestroy(): void {}

  proceedToExecution() {
    this.router.navigate(['/execution']);
  }
}
