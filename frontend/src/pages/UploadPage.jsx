import { useState, useRef } from 'react';
import { filesAPI } from '../services/api';
import { Upload, X, FileText } from 'lucide-react';

export default function UploadPage() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  const handleFile = (selected) => {
    if (!selected) return;
    if (selected.size > 50 * 1024 * 1024) {
      setError('File too large. Maximum size is 50 MB.');
      return;
    }
    setFile(selected);
    setMessage('');
    setError('');
  };

  const handleFileChange = (e) => {
    handleFile(e.target.files[0]);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    handleFile(dropped);
  };

  const handleUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    setProgress(0);
    setError('');
    setMessage('');

    try {
      await filesAPI.upload(formData, (p) => setProgress(p));

      setProgress(100);
      setMessage(`"${file.name}" uploaded successfully!`);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      if (err.code === 'ERR_BAD_REQUEST' && err.response?.status === 413) {
        setError('File too large. Maximum size is 50 MB.');
      } else {
        setError(err.response?.data?.error || 'Upload failed');
      }
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Upload File</h2>
      <p className="text-muted-foreground">Upload images or PDFs to your personal storage. Max 50 MB.</p>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
          dragging
            ? 'border-primary bg-primary/5'
            : 'border-border hover:border-primary/50'
        }`}
      >
        <div className="space-y-4">
          <Upload className="w-10 h-10 mx-auto text-muted-foreground" />
          {dragging ? (
            <p className="text-sm font-medium text-primary">Drop your file here</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Drag & drop or <span className="text-primary font-medium">click to select</span> a file
            </p>
          )}
          <p className="text-xs text-muted-foreground">Images and PDFs up to 50 MB</p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {file && (
        <div className="flex items-center justify-between p-4 bg-muted rounded-md">
          <div className="flex items-center gap-3 min-w-0">
            {file.type.startsWith('image/') ? (
              <div className="w-10 h-10 rounded bg-background flex items-center justify-center overflow-hidden flex-shrink-0">
                <img
                  src={URL.createObjectURL(file)}
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <FileText className="w-10 h-10 text-muted-foreground flex-shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatSize(file.size)}</p>
            </div>
          </div>
          {!uploading && (
            <button
              onClick={() => { setFile(null); if (inputRef.current) inputRef.current.value = ''; }}
              className="p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Uploading...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2">
            <div
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {message && (
        <div className="p-3 text-sm text-green-600 bg-green-50 dark:bg-green-950 dark:text-green-400 rounded-md">
          {message}
        </div>
      )}

      {error && (
        <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950 rounded-md">
          {error}
        </div>
      )}

      <button
        onClick={handleUpload}
        disabled={!file || uploading}
        className="px-6 py-2 bg-primary text-primary-foreground rounded-md font-medium hover:opacity-90 disabled:opacity-50"
      >
        {uploading ? 'Uploading...' : 'Upload'}
      </button>
    </div>
  );
}
