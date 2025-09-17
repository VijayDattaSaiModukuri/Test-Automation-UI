import { Component, OnInit } from '@angular/core';
import { DataService, TestStep } from '../services/data.service';

@Component({
  selector: 'app-report-summary',
  templateUrl: './report-summary.component.html',
  styleUrls: ['./report-summary.component.css']
})
export class ReportSummaryComponent implements OnInit {
  steps: TestStep[] = [];
  total = 0;
  passed = 0;
  failed = 0;
  executionTime = '00:00:00';
  browser = 'Chrome';

  ngOnInit(): void {
    this.steps = this.dataSvc.getSteps();
    this.total = this.steps.length;
    this.passed = this.steps.filter(s => s.status === 'SUCCESS').length;
    this.failed = this.steps.filter(s => s.status === 'FAIL').length;
  }

  constructor(private dataSvc: DataService) {}

  export(format: string) {
    if (format === 'JSON') {
      const blob = new Blob([JSON.stringify(this.steps, null, 2)], {type: 'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'report.json'; a.click();
      URL.revokeObjectURL(url);
    } else {
      alert('Export ' + format + ' is demo-only in this frontend package.');
    }
  }
}
