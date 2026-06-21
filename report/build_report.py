import os
import subprocess

OUT_DIR = "/Users/aditya/.gemini/antigravity-ide/brain/5403e6a2-e133-4e5a-930d-9c92205bee99"
WORKSPACE_DIR = "/Users/aditya/Downloads/Internship"
REPORT_DIR = os.path.join(WORKSPACE_DIR, "report")
PAGES_DIR = os.path.join(REPORT_DIR, "pages")

TEMPLATE = """<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>PetroAI Operations Intelligence Report</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
    
    body {
      margin: 0;
      padding: 0;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      background: #FFFFFF;
      color: #1E293B;
      font-size: 10.5pt;
      line-height: 1.55;
    }
    
    @page {
      size: A4;
      margin: 0;
    }
    
    @media print {
      body {
        -webkit-print-color-adjust: exact;
        margin: 0;
      }
    }
    
    .page {
      width: 210mm;
      height: 297mm;
      page-break-after: always;
      page-break-inside: avoid;
      box-sizing: border-box;
      padding: 25mm 20mm 25mm 20mm;
      position: relative;
      overflow: hidden;
    }
    
    /* Header layout */
    .page-header {
      position: absolute;
      top: 12mm;
      left: 20mm;
      right: 20mm;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #E2E8F0;
      padding-bottom: 2mm;
      font-size: 8pt;
      color: #64748B;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    /* Footer layout */
    .page-footer {
      position: absolute;
      bottom: 12mm;
      left: 20mm;
      right: 20mm;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid #E2E8F0;
      padding-top: 2mm;
      font-size: 8pt;
      color: #64748B;
      font-weight: 600;
    }
    
    .footer-left {
      color: #DC2626; /* Confidential in red */
      font-weight: 700;
      letter-spacing: 0.5px;
    }
    
    .footer-right {
      color: #475569;
    }
    
    /* Cover Page Styling */
    .cover {
      background: linear-gradient(135deg, #0B132B 0%, #1C2541 100%);
      color: #FFFFFF;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 35mm 25mm 35mm 25mm !important;
    }
    
    .cover-top {
      display: flex;
      align-items: center;
      gap: 3mm;
    }
    
    .cover-logo-icon {
      font-size: 24pt;
    }
    
    .cover-logo-text {
      font-size: 16pt;
      font-weight: 800;
      letter-spacing: 1px;
      color: #F97316;
    }
    
    .cover-middle {
      margin-top: 15mm;
    }
    
    .cover-title {
      font-size: 30pt;
      font-weight: 800;
      line-height: 1.25;
      color: #FFFFFF;
      margin-bottom: 5mm;
    }
    
    .cover-subtitle {
      font-size: 15pt;
      font-weight: 500;
      color: #94A3B8;
      margin-bottom: 15mm;
      border-left: 4px solid #F97316;
      padding-left: 5mm;
    }
    
    .cover-details {
      margin-top: 10mm;
      font-size: 10pt;
      color: #CBD5E1;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5mm;
      border-top: 1px solid #334155;
      padding-top: 10mm;
    }
    
    .cover-details-item span {
      display: block;
      font-size: 8pt;
      color: #64748B;
      text-transform: uppercase;
      font-weight: 700;
      margin-bottom: 1mm;
    }
    
    .cover-details-item p {
      margin: 0;
      font-weight: 600;
      color: #E2E8F0;
    }
    
    .cover-bottom {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 2px solid #F97316;
      padding-top: 8mm;
    }
    
    .cover-org {
      font-size: 12pt;
      font-weight: 700;
      color: #FFFFFF;
    }
    
    .cover-org-sub {
      font-size: 9pt;
      color: #94A3B8;
    }
    
    /* Content Elements styling */
    h1 {
      font-size: 18pt;
      font-weight: 800;
      color: #0F172A;
      margin-top: 8mm;
      margin-bottom: 5mm;
      border-bottom: 2px solid #F97316;
      padding-bottom: 2mm;
    }
    
    h2 {
      font-size: 13pt;
      font-weight: 700;
      color: #1E3A8A;
      margin-top: 6mm;
      margin-bottom: 3mm;
    }
    
    h3 {
      font-size: 10.5pt;
      font-weight: 600;
      color: #0F172A;
      margin-top: 4mm;
      margin-bottom: 2mm;
    }
    
    p {
      margin-top: 0;
      margin-bottom: 4mm;
      text-align: justify;
    }
    
    ul, ol {
      margin-top: 0;
      margin-bottom: 4mm;
      padding-left: 6mm;
    }
    
    li {
      margin-bottom: 2mm;
    }
    
    /* Tables */
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 4mm;
      font-size: 8.5pt;
    }
    
    th {
      background-color: #1E3A8A;
      color: white;
      text-align: left;
      font-weight: 600;
      padding: 2mm 2.5mm;
      border: 1px solid #1E3A8A;
    }
    
    td {
      padding: 2mm 2.5mm;
      border: 1px solid #E2E8F0;
    }
    
    tr:nth-child(even) td {
      background-color: #F8FAFC;
    }
    
    /* Code block styling */
    pre {
      background-color: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 4px;
      padding: 2.5mm 3.5mm;
      font-family: 'Courier New', Courier, monospace;
      font-size: 7.5pt;
      line-height: 1.35;
      overflow: hidden;
      margin-top: 0;
      margin-bottom: 4mm;
      white-space: pre-wrap;
    }
    
    code {
      font-family: 'Courier New', Courier, monospace;
      background-color: #F1F5F9;
      padding: 0.5mm 1mm;
      border-radius: 3px;
      font-size: 8.5pt;
    }
    
    /* Images and Captions */
    .figure-container {
      text-align: center;
      margin-bottom: 4mm;
      margin-top: 2mm;
    }
    
    .figure-container img {
      max-width: 95%;
      max-height: 100mm;
      border: 1px solid #CBD5E1;
      border-radius: 6px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    }
    
    .figure-caption {
      font-size: 8pt;
      color: #64748B;
      margin-top: 1.5mm;
      font-style: italic;
    }
    
    .divider {
      height: 1px;
      background-color: #E2E8F0;
      margin: 6mm 0;
    }
    
    .quote-box {
      background-color: #EFF6FF;
      border-left: 4px solid #1E3A8A;
      padding: 3.5mm;
      margin-bottom: 4mm;
      font-style: italic;
      border-radius: 0 4px 4px 0;
    }
    
    .alert-box {
      background-color: #FEF2F2;
      border-left: 4px solid #DC2626;
      padding: 3.5mm;
      margin-bottom: 4mm;
      border-radius: 0 4px 4px 0;
    }
    
    .alert-title {
      font-weight: 700;
      color: #991B1B;
      margin-bottom: 1mm;
      font-size: 9pt;
    }
    
    .alert-content {
      font-size: 8.5pt;
      color: #7F1D1D;
    }
    
    .toc-list {
      list-style: none;
      padding-left: 0;
    }
    
    .toc-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 2mm;
      border-bottom: 1px dotted #CBD5E1;
      font-size: 10pt;
    }
    
    .toc-name {
      background-color: white;
      padding-right: 4px;
    }
    
    .toc-page {
      background-color: white;
      padding-left: 4px;
      font-weight: 600;
    }
    
    .signature-section {
      margin-top: 25mm;
      display: flex;
      justify-content: space-between;
    }
    
    .signature-box {
      width: 45%;
      border-top: 1px solid #94A3B8;
      padding-top: 2mm;
      text-align: center;
      font-size: 9.5pt;
      color: #475569;
    }
  </style>
</head>
<body>
  {pages_html}
</body>
</html>
"""

def build():
  print("Loading pages and compiling report...")
  pages_html = []
  
  for page_num in range(1, 31):
    file_path = os.path.join(PAGES_DIR, f"page{page_num}.html")
    if not os.path.exists(file_path):
      print(f"Error: {file_path} is missing!")
      return
    
    with open(file_path, "r", encoding="utf-8") as f:
      content = f.read().strip()
      
    # If it is the cover page (page 1), we don't need header/footer
    if page_num == 1:
      pages_html.append(f'<div class="page cover">{content}</div>')
    else:
      # Header and footer HTML
      header_html = f"""
      <div class="page-header">
        <span>PetroAI — Operations Intelligence Platform</span>
        <span>HPCL Operations & Safety Division</span>
      </div>
      """
      footer_html = f"""
      <div class="page-footer">
        <span class="footer-left"></span>
        <span class="footer-right">Page {page_num} of 30</span>
      </div>
      """
      pages_html.append(f'<div class="page">{header_html}{content}{footer_html}</div>')

  # Combine and save report.html
  combined_html = TEMPLATE.replace("{pages_html}", "\n".join(pages_html))
  report_html_path = os.path.join(REPORT_DIR, "report.html")
  with open(report_html_path, "w", encoding="utf-8") as f:
    f.write(combined_html)
  print(f"Successfully generated: {report_html_path}")

  # Convert HTML to PDF using headless Chrome
  pdf_path = os.path.join(WORKSPACE_DIR, "PetroAI_Operations_Intelligence_Report.pdf")
  print(f"Compiling PDF using Google Chrome at {pdf_path}...")
  chrome_cmd = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "--headless",
    "--disable-gpu",
    f"--print-to-pdf={pdf_path}",
    report_html_path
  ]
  try:
    result = subprocess.run(chrome_cmd, capture_output=True, text=True, check=True)
    print("PDF compilation complete!")
    print(f"Output: {result.stdout}")
  except Exception as e:
    print(f"Error compiling PDF: {e}")

if __name__ == "__main__":
  build()
