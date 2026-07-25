import { useState, useEffect } from 'react';
import { filesAPI } from '../services/api';
import { FileText, Image, Trash2, AlertTriangle } from 'lucide-react';

export default function MediaPage() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const res = await filesAPI.getAll();
      setFiles(res.data.files);
    } catch (err) {
      setError('Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await filesAPI.delete(id);
      setFiles(files.filter((f) => f.id !== id));
    } catch (err) {
      setError('Failed to delete file');
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold">My Media</h2>
        <p className="text-muted-foreground">Loading files...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">My Media</h2>
      <p className="text-muted-foreground">
        {files.length === 0 ? 'No files uploaded yet.' : `${files.length} file(s)`}
      </p>

      {error && (
        <div className="p-3 text-sm text-red-500 bg-red-50 dark:bg-red-950 rounded-md">
          {error}
        </div>
      )}

      {files.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {files.map((file) => (
            <FileCard
              key={file.id}
              file={file}
              onDelete={handleDelete}
              formatSize={formatSize}
              formatDate={formatDate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FileCard({ file, onDelete, formatSize, formatDate }) {
  const [imgError, setImgError] = useState(false);

  const isImage = file.mimeType.startsWith('image/');
  const isPDF = file.mimeType === 'application/pdf';

  const renderPreview = () => {
    if (isImage && !imgError) {
      return (
        <img
          src={file.url}
          alt={file.originalName}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      );
    }

    if (isImage && imgError) {
      return (
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <AlertTriangle className="w-12 h-12 text-yellow-500" />
          <span className="text-xs">Failed to load image</span>
        </div>
      );
    }

    if (isPDF) {
      return (
        <iframe
          src={file.url}
          className="w-full h-full border-0"
          title={file.originalName}
          onError={() => {}}
        />
      );
    }

    return <FileText className="w-16 h-16 text-muted-foreground" />;
  };

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-card hover:shadow-md transition-shadow">
      <div className="aspect-square bg-muted flex items-center justify-center overflow-hidden">
        {renderPreview()}
      </div>
      <div className="p-3 space-y-2">
        <p className="text-sm font-medium truncate" title={file.originalName}>
          {file.originalName}
        </p>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{formatSize(file.size)}</span>
          <span>{formatDate(file.createdAt)}</span>
        </div>
        <div className="flex gap-2 pt-1">
          <a
            href={file.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 text-center py-1.5 text-xs font-medium bg-primary text-primary-foreground rounded hover:opacity-90"
          >
            Open
          </a>
          <button
            onClick={() => onDelete(file.id, file.originalName)}
            className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950 rounded"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
