import io

import pandas as pd
import pdfplumber


def analyze_uploaded_file(file_bytes: bytes, file_name: str) -> dict:
    """Parses Excel, CSV, or PDF files in memory and returns extracted summary metrics."""
    ext = file_name.rsplit('.', 1)[-1].lower() if '.' in file_name else ''
    result = {'file_type': ext or 'unknown', 'parsed': False}

    if not file_bytes:
        return result

    try:
        if ext in ('xlsx', 'xls'):
            excel = pd.ExcelFile(io.BytesIO(file_bytes))
            sheets = []
            total_rows = 0
            for sheet_name in excel.sheet_names[:5]:
                df = excel.parse(sheet_name)
                row_count = int(len(df))
                total_rows += row_count
                sheets.append(
                    {
                        'name': str(sheet_name),
                        'rows': row_count,
                        'columns': [str(c) for c in df.columns[:12]],
                    }
                )
            return {
                'file_type': ext,
                'parsed': True,
                'sheet_count': len(excel.sheet_names),
                'total_rows': total_rows,
                'sheets': sheets,
            }

        if ext == 'csv':
            df = pd.read_csv(io.BytesIO(file_bytes))
            return {
                'file_type': 'csv',
                'parsed': True,
                'total_rows': int(len(df)),
                'column_count': int(len(df.columns)),
                'columns': [str(c) for c in df.columns[:12]],
            }

        if ext == 'pdf':
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                page_count = len(pdf.pages)
                table_count = 0
                char_count = 0
                for page in pdf.pages[:15]:
                    text = page.extract_text() or ''
                    char_count += len(text)
                    tables = page.extract_tables() or []
                    table_count += len(tables)
            return {
                'file_type': 'pdf',
                'parsed': True,
                'page_count': page_count,
                'table_count': table_count,
                'character_count': char_count,
            }
    except Exception as exc:
        result['error'] = str(exc)

    return result
