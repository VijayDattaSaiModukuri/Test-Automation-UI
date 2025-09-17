import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { AppComponent } from './app.component';
import { UploadTestCasesComponent } from './upload-test-cases/upload-test-cases.component';
import { TestExecutionComponent } from './test-execution/test-execution.component';
import { ReportSummaryComponent } from './report-summary/report-summary.component';
import { DataService } from './services/data.service';

@NgModule({
  declarations: [
    AppComponent,
    UploadTestCasesComponent,
    TestExecutionComponent,
    ReportSummaryComponent
  ],
  imports: [
    BrowserModule,
    FormsModule,
    RouterModule.forRoot([
      { path: '', redirectTo: 'upload', pathMatch: 'full' },
      { path: 'upload', component: UploadTestCasesComponent },
      { path: 'execution', component: TestExecutionComponent },
      { path: 'report', component: ReportSummaryComponent }
    ])
  ],
  providers: [DataService],
  bootstrap: [AppComponent]
})
export class AppModule { }
