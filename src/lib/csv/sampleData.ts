export const EXAMPLE_QUESTIONS = [
  "Which region grew fastest last month?",
  "Show me the top 5 customers by revenue",
  "Find outliers in monthly sales",
  "What's the correlation between price and units sold?",
  "Plot the trend of orders over time",
  "Break down revenue by product category",
] as const;

export const SAMPLE_DATASET_NAME = "datapilot_demo_sales.csv";

export const SAMPLE_CSV = `date,region,product,revenue,units_sold,customer_segment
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

export function createSampleCsvFile(): File {
  return new File([SAMPLE_CSV], SAMPLE_DATASET_NAME, { type: "text/csv" });
}
