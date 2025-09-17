// ...existing code...
import { Component, OnInit, NgZone, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { DataService, TestStep } from '../services/data.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-test-execution',
  templateUrl: './test-execution.component.html',
  styleUrls: ['./test-execution.component.css']
})
export class TestExecutionComponent implements OnInit, OnDestroy {
  steps: TestStep[] = [];
  logs: string[] = [];
  progress = 0;
  running = false;

  @ViewChild('liveImg', { static: true }) liveImg!: ElementRef<HTMLImageElement>;
  ws!: WebSocket | null;
  connected = false;

  constructor(private dataSvc: DataService, private router: Router, private ngZone: NgZone) {}

  ngOnInit(): void {
    this.steps = this.dataSvc.getSteps();
    if (!this.steps || this.steps.length === 0) {
      this.router.navigate(['/upload']);
    }
    this.connectWS();
  }

  ngOnDestroy(): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
  }

  connectWS() {
    try {
      this.ws = new WebSocket('ws://localhost:8080');
      this.ws.binaryType = 'arraybuffer';
      this.ws.onopen = () => {
        this.ngZone.run(() => this.connected = true);
        console.log('WS connected');
      };
      this.ws.onmessage = (ev) => {
        // server sends base64 strings
        const data = ev.data;
        // If server sends raw base64 string:
        this.ngZone.run(() => {
          this.liveImg.nativeElement.src = 'data:image/png;base64,' + data;
        });
      };
      this.ws.onclose = () => this.ngZone.run(() => this.connected = false);
      this.ws.onerror = () => this.ngZone.run(() => this.connected = false);
    } catch (e) {
      console.error('WS connect error', e);
    }
  }

  openLiveBrowser() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const cmd = { action: 'start', url: 'https://example.com', visible: true };
      this.ws.send(JSON.stringify(cmd));
    } else {
      alert('Live feed server is not reachable. Start server and try again.');
    }
  }

  closeLiveBrowser() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'stop' }));
    }
  }

  // ...existing methods startExecution, resetAll ...
  async startExecution() {
    if (this.running) return;
    this.running = true;
    this.logs = [];
    const total = this.steps.length;
    await this.dataSvc.runMockExecution((index, step, log) => { 
      this.ngZone.run(() => {
        this.steps[index] = {...step};
        this.logs.unshift(log);
        this.progress = Math.round(((index+1)/total)*100);
      });
    });
    this.running = false;
  }

  resetAll() {
    this.steps.forEach(s => s.status = 'PENDING');
    this.logs = [];
    this.progress = 0;
  }
}