import { Injectable } from '@angular/core';

export interface TestStep {
  Action: string;
  Selector: string;
  Value?: string;
  Format?: string;
  status?: 'PENDING' | 'SUCCESS' | 'FAIL';
  screenshot?: string;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  steps: TestStep[] = [];

  setSteps(s: TestStep[]) {

    this.steps = s.map((r, i) => ({
      ...r,
      status: 'PENDING',
      screenshot: ''
    }));
  }

  getSteps() {
    return this.steps;
  }

  
  async runMockExecution(onUpdate: (index:number, step: TestStep, log: string)=>void) {
    for (let i=0;i<this.steps.length;i++) {
      await new Promise(res => setTimeout(res, 700));
     
      const ok = Math.random() > 0.12;
      this.steps[i].status = ok ? 'SUCCESS' : 'FAIL';
      this.steps[i].screenshot = 'assets/screenshot-placeholder.png';
      const log = ok ? `Step ${i+1} - ${this.steps[i].Action} ➜ SUCCESS` : `Step ${i+1} - ${this.steps[i].Action} ➜ FAIL`;
      onUpdate(i, this.steps[i], log);
      if (!ok) {
       
      }
    }
  }
}
