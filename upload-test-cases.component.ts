import { Component } from '@angular/core';
import * as XLSX from 'xlsx';
import { DataService, TestStep } from '../services/data.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-upload-test-cases',
  templateUrl: './upload-test-cases.component.html',
  styleUrls: ['./upload-test-cases.component.css']
})
export class UploadTestCasesComponent {
  uploadedFile: File | null = null;
  errorMessage = '';
  previewRows: any[] = [];
  allowedTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv'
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
    if (!this.allowedTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
      this.errorMessage = 'Invalid file type. Use .xlsx .xls or .csv';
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
    const reader = new FileReader();
    reader.onload = (e:any) => {
      const data = e.target.result;
      let wb;
      try {
        wb = XLSX.read(data, { type: 'binary' });
      } catch (err) {
       
        const arr = new Uint8Array(data);
        wb = XLSX.read(arr, { type: 'array' });
      }
      const firstSheet = wb.SheetNames[0];
      const ws = wb.Sheets[firstSheet];
      const json = XLSX.utils.sheet_to_json(ws, { defval: '' });
      this.previewRows = json;
      const mapped: TestStep[] = json.map((r:any) => ({
        Action: r['Action'] || r['action'] || r['ACTION'] || '',
        Selector: r['Selector'] || r['selector'] || r['SELECTOR'] || '',
        Value: r['Value'] || r['value'] || r['VALUE'] || '',
        Format: r['Format'] || r['format'] || r['FORMAT'] || ''
      }));
      this.dataSvc.setSteps(mapped);
    };
  
    reader.readAsBinaryString(file);
  }

  proceedToExecution() {
    this.router.navigate(['/execution']);
  }
}
