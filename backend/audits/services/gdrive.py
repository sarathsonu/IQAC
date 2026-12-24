import io
import os

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload

DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file']
TOKEN_URI = 'https://oauth2.googleapis.com/token'


def is_drive_configured() -> bool:
    """Returns True when all required Google Drive OAuth2 env vars are present."""
    return all(
        os.getenv(key, '').strip()
        for key in (
            'GOOGLE_CLIENT_ID',
            'GOOGLE_CLIENT_SECRET',
            'GOOGLE_REFRESH_TOKEN',
            'GOOGLE_DRIVE_FOLDER_ID',
        )
    )


def _get_drive_service():
    creds = Credentials(
        token=None,
        refresh_token=os.getenv('GOOGLE_REFRESH_TOKEN', '').strip(),
        token_uri=TOKEN_URI,
        client_id=os.getenv('GOOGLE_CLIENT_ID', '').strip(),
        client_secret=os.getenv('GOOGLE_CLIENT_SECRET', '').strip(),
        scopes=DRIVE_SCOPES,
    )
    creds.refresh(Request())
    return build('drive', 'v3', credentials=creds, cache_discovery=False)


def upload_file_to_drive(
    file_bytes: bytes,
    file_name: str,
    mime_type: str = 'application/octet-stream',
) -> dict:
    """Streams raw bytes from memory to the configured Google Drive folder."""
    if not is_drive_configured():
        return {'drive_file_id': '', 'web_view_link': ''}

    service = _get_drive_service()
    folder_id = os.getenv('GOOGLE_DRIVE_FOLDER_ID', '').strip()

    metadata = {
        'name': file_name,
        'parents': [folder_id],
    }
    media = MediaIoBaseUpload(
        io.BytesIO(file_bytes),
        mimetype=mime_type or 'application/octet-stream',
        resumable=True,
    )
    created = (
        service.files()
        .create(
            body=metadata,
            media_body=media,
            fields='id, webViewLink',
        )
        .execute()
    )
    file_id = created.get('id', '')

    # Make readable by anyone with the link so Coordinator/Dean can preview in browser.
    if file_id:
        try:
            service.permissions().create(
                fileId=file_id,
                body={'type': 'anyone', 'role': 'reader'},
            ).execute()
        except Exception:
            pass

    return {
        'drive_file_id': file_id,
        'web_view_link': created.get('webViewLink', ''),
    }


def delete_file_from_drive(drive_file_id: str) -> bool:
    """Deletes a file from Google Drive by file ID."""
    if not drive_file_id or not is_drive_configured():
        return False
    try:
        service = _get_drive_service()
        service.files().delete(fileId=drive_file_id).execute()
        return True
    except Exception:
        return False
