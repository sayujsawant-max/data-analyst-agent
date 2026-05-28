// Built-in demo datasets surfaced on the upload screen. Each one is small
// enough to inline as a string, broad enough to exercise different chart
// types, and named so an interviewer immediately understands what's being
// analysed.

export interface SampleDataset {
  id: string;
  fileName: string;
  label: string;
  description: string;
  csv: string;
}

const SALES_CSV = `date,region,product,revenue,units_sold,customer_segment
2025-01-04,APAC,Aurora Headset,1289.50,12,Enterprise
2025-01-05,EMEA,Nimbus Tablet,4520.00,38,SMB
2025-01-06,NA,Pulse Smartwatch,860.25,21,Consumer
2025-01-07,APAC,Aurora Headset,2110.75,18,SMB
2025-01-09,LATAM,Nimbus Tablet,1750.00,14,Consumer
2025-01-11,EMEA,Pulse Smartwatch,3420.40,29,Enterprise
2025-01-12,NA,Echo Speaker,920.00,16,Consumer
2025-01-14,APAC,Echo Speaker,1180.30,21,SMB
2025-01-15,EMEA,Aurora Headset,2890.10,25,Enterprise
2025-01-18,NA,Nimbus Tablet,5310.00,44,Enterprise
2025-01-19,LATAM,Pulse Smartwatch,640.00,11,Consumer
2025-01-21,APAC,Nimbus Tablet,1920.75,17,SMB
2025-01-23,EMEA,Echo Speaker,2080.50,32,SMB
2025-01-25,NA,Aurora Headset,3120.00,24,Enterprise
2025-01-27,APAC,Pulse Smartwatch,1480.90,19,Consumer
2025-01-29,LATAM,Echo Speaker,560.00,9,Consumer
2025-01-30,EMEA,Nimbus Tablet,4860.00,41,Enterprise
2025-02-01,NA,Pulse Smartwatch,1010.40,18,SMB
2025-02-03,APAC,Aurora Headset,2275.00,20,Enterprise
2025-02-05,EMEA,Echo Speaker,1390.25,22,Consumer
2025-02-07,LATAM,Aurora Headset,710.00,8,Consumer
2025-02-09,NA,Nimbus Tablet,4990.00,42,Enterprise
2025-02-11,APAC,Echo Speaker,1240.50,19,SMB
2025-02-12,EMEA,Pulse Smartwatch,3580.00,31,Enterprise
2025-02-14,NA,Aurora Headset,2680.75,23,SMB
`;

// 35 churn rows — booleans, mixed types, a missing column, and a clear
// target variable so questions like "what's the churn rate" or "which plan
// churns the most" produce useful charts.
const CHURN_CSV = `customer_id,signup_date,plan,monthly_charge,tenure_months,support_tickets,country,churned
C-0001,2023-04-12,Pro,49.00,18,2,US,false
C-0002,2023-05-30,Basic,12.00,17,0,UK,false
C-0003,2023-06-14,Enterprise,199.00,16,4,US,false
C-0004,2023-07-02,Pro,49.00,15,1,DE,false
C-0005,2023-07-19,Basic,12.00,14,3,IN,true
C-0006,2023-08-04,Pro,49.00,14,2,US,false
C-0007,2023-08-21,Basic,12.00,13,5,BR,true
C-0008,2023-09-09,Pro,49.00,13,1,FR,false
C-0009,2023-09-27,Enterprise,199.00,12,2,US,false
C-0010,2023-10-12,Basic,12.00,12,4,IN,true
C-0011,2023-10-30,Pro,49.00,11,1,UK,false
C-0012,2023-11-15,Pro,49.00,11,3,US,false
C-0013,2023-12-02,Basic,12.00,10,6,BR,true
C-0014,2023-12-20,Enterprise,199.00,10,1,DE,false
C-0015,2024-01-08,Pro,49.00,9,2,US,false
C-0016,2024-01-24,Basic,12.00,9,4,IN,true
C-0017,2024-02-11,Pro,49.00,8,1,FR,false
C-0018,2024-02-28,Enterprise,199.00,8,0,US,false
C-0019,2024-03-15,Basic,12.00,7,5,BR,true
C-0020,2024-04-01,Pro,49.00,7,2,UK,false
C-0021,2024-04-18,Pro,49.00,6,3,US,true
C-0022,2024-05-05,Basic,12.00,6,4,IN,true
C-0023,2024-05-22,Enterprise,199.00,5,1,DE,false
C-0024,2024-06-09,Pro,49.00,5,2,US,false
C-0025,2024-06-26,Basic,12.00,4,5,BR,true
C-0026,2024-07-13,Pro,49.00,4,1,FR,false
C-0027,2024-07-30,Enterprise,199.00,3,0,US,false
C-0028,2024-08-16,Basic,12.00,3,4,IN,true
C-0029,2024-09-02,Pro,49.00,2,2,UK,false
C-0030,2024-09-19,Pro,49.00,2,1,US,false
C-0031,2024-10-06,Basic,12.00,1,3,BR,true
C-0032,2024-10-23,Enterprise,199.00,1,0,DE,false
C-0033,2024-11-09,Pro,49.00,1,,US,false
C-0034,2024-11-26,Basic,12.00,1,2,IN,true
C-0035,2024-12-13,Pro,49.00,0,1,FR,false
`;

// 30 rows of NPS-style survey data: respondent demographics + 0–10 score +
// open-ended category. Good for distributions (histogram), categorical
// breakdowns (bar), and missingness questions (the comment column is sparse).
const NPS_CSV = `response_date,respondent_id,country,segment,plan,nps_score,csat_score,would_recommend
2025-03-01,R-1001,US,SMB,Pro,9,4.5,true
2025-03-01,R-1002,UK,Enterprise,Enterprise,10,5.0,true
2025-03-02,R-1003,US,Consumer,Basic,6,3.0,false
2025-03-02,R-1004,DE,SMB,Pro,8,4.0,true
2025-03-03,R-1005,IN,Consumer,Basic,3,2.0,false
2025-03-03,R-1006,US,Enterprise,Enterprise,9,4.5,true
2025-03-04,R-1007,FR,SMB,Pro,7,3.5,true
2025-03-04,R-1008,BR,Consumer,Basic,4,2.5,false
2025-03-05,R-1009,US,SMB,Pro,10,5.0,true
2025-03-05,R-1010,UK,Enterprise,Enterprise,8,4.0,true
2025-03-06,R-1011,US,Consumer,Basic,5,3.0,false
2025-03-06,R-1012,DE,SMB,Pro,9,4.5,true
2025-03-07,R-1013,IN,Consumer,Basic,2,1.5,false
2025-03-07,R-1014,US,Enterprise,Enterprise,10,5.0,true
2025-03-08,R-1015,FR,SMB,Pro,7,3.5,true
2025-03-08,R-1016,BR,Consumer,Basic,3,2.0,false
2025-03-09,R-1017,US,SMB,Pro,8,4.0,true
2025-03-09,R-1018,UK,Enterprise,Enterprise,9,4.5,true
2025-03-10,R-1019,US,Consumer,Basic,6,3.0,false
2025-03-10,R-1020,DE,SMB,Pro,10,5.0,true
2025-03-11,R-1021,IN,Consumer,Basic,4,2.5,false
2025-03-11,R-1022,US,Enterprise,Enterprise,9,4.5,true
2025-03-12,R-1023,FR,SMB,Pro,8,4.0,true
2025-03-12,R-1024,BR,Consumer,Basic,5,3.0,false
2025-03-13,R-1025,US,SMB,Pro,9,4.5,true
2025-03-13,R-1026,UK,Enterprise,Enterprise,10,5.0,true
2025-03-14,R-1027,US,Consumer,Basic,3,2.0,false
2025-03-14,R-1028,DE,SMB,Pro,8,4.0,true
2025-03-15,R-1029,IN,Consumer,Basic,5,2.5,false
2025-03-15,R-1030,US,Enterprise,Enterprise,9,4.5,true
`;

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: "sales",
    fileName: "datapilot_demo_sales.csv",
    label: "Sales",
    description:
      "25 rows · regional product sales (date, region, product, revenue, units_sold, segment). Best for trends, top-N, breakdowns.",
    csv: SALES_CSV,
  },
  {
    id: "churn",
    fileName: "datapilot_demo_churn.csv",
    label: "Customer churn",
    description:
      "35 customers · plan, tenure, support tickets, country, churned (boolean). Best for churn rate, plan comparisons, missing values.",
    csv: CHURN_CSV,
  },
  {
    id: "nps",
    fileName: "datapilot_demo_nps.csv",
    label: "NPS survey",
    description:
      "30 responses · NPS score (0–10), CSAT, recommend (boolean), segment. Best for distributions, score histograms, segment splits.",
    csv: NPS_CSV,
  },
];

// Back-compat with anything still referencing the old single-sample exports.
export const SAMPLE_DATASET_NAME = SAMPLE_DATASETS[0].fileName;
export const SAMPLE_CSV = SAMPLE_DATASETS[0].csv;

export function createSampleCsvFile(id: string = "sales"): File {
  const sample =
    SAMPLE_DATASETS.find((s) => s.id === id) ?? SAMPLE_DATASETS[0];
  return new File([sample.csv], sample.fileName, { type: "text/csv" });
}
