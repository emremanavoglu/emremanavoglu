import React, { useCallback, useRef, useState } from 'react';
import { Upload, FileCheck, X, AlertCircle, Loader2 } from 'lucide-react';

interface ParseResult {
  volume_cm3: number;
  surface_area_cm2: number;
  bounding_box: { x: number; y: number; z: number };
  triangle_count: number;
}

interface FileUploadProps {
  onFileAnalyzed: (file: File, filePath: string, originalFilename: string, parseResult: ParseResult) => void;
  onFileRemoved: () => void;
  currentFile: File | null;
  parseResult: ParseResult | null;
  disabled?: boolean;
}

export default function FileUpload({
  onFileAnalyzed,
  onFileRemoved,
  currentFile,
  parseResult,
  disabled,
}: FileUploadProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      const allowed = ['.stl', '.obj', '.3mf'];
      const ext = '.' + file.name.split('.').pop()?.toLowerCase();

      if (!allowed.includes(ext)) {
        setError('Only STL, OBJ, and 3MF files are supported.');
        return;
      }

      if (file.size > 50 * 1024 * 1024) {
        setError('File size exceeds 50MB limit.');
        return;
      }

      setError(null);
      setIsUploading(true);

      try {
        // Upload file to get analysis (we need technology_id and material_id for a full quote,
        // but for file analysis we'll use the quote endpoint with placeholder data or
        // upload to a dedicated parse endpoint)
        // Since we're doing a two-step flow (upload then configure), we'll parse the file
        // client-side for display, and send it when requesting a quote

        // For now, store the file reference and signal ready
        // The actual upload happens at quote request time
        // We'll simulate quick analysis by reading file size
        const formData = new FormData();
        formData.append('file', file);
        formData.append('technology_id', '1');
        formData.append('material_id', '1');
        formData.append('quantity', '1');

        const res = await fetch('/api/quote', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error || 'Failed to analyze file');
        }

        const data = await res.json();
        onFileAnalyzed(file, data.file_path, data.original_filename, data.parse_result);
      } catch (err: any) {
        setError(err.message || 'Failed to upload and analyze file');
      } finally {
        setIsUploading(false);
      }
    },
    [onFileAnalyzed]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      if (disabled || isUploading) return;

      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [disabled, isUploading, processFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragOver(true);
  }, [disabled]);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
      e.target.value = '';
    },
    [processFile]
  );

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (currentFile && parseResult) {
    return (
      <div className="card p-5">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center flex-shrink-0">
              <FileCheck className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="font-medium text-gray-900 text-sm">{currentFile.name}</p>
              <p className="text-xs text-gray-500 mt-0.5">{formatSize(currentFile.size)}</p>
            </div>
          </div>
          <button
            onClick={onFileRemoved}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded"
            aria-label="Remove file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500 mb-1">Volume</p>
            <p className="text-sm font-semibold text-gray-900">
              {parseResult.volume_cm3.toFixed(2)} cm³
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500 mb-1">Surface Area</p>
            <p className="text-sm font-semibold text-gray-900">
              {parseResult.surface_area_cm2.toFixed(1)} cm²
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-3 text-center">
            <p className="text-xs text-gray-500 mb-1">Bounding Box</p>
            <p className="text-sm font-semibold text-gray-900">
              {parseResult.bounding_box.x.toFixed(0)} ×{' '}
              {parseResult.bounding_box.y.toFixed(0)} ×{' '}
              {parseResult.bounding_box.z.toFixed(0)} mm
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-400 mt-3 text-center">
          {parseResult.triangle_count.toLocaleString()} triangles
        </p>
      </div>
    );
  }

  return (
    <div>
      <div
        className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
          isDragOver
            ? 'border-indigo-500 bg-indigo-50'
            : 'border-gray-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/30'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !disabled && !isUploading && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".stl,.obj,.3mf"
          className="hidden"
          onChange={handleFileInput}
          disabled={disabled || isUploading}
        />

        <div className="flex flex-col items-center gap-3">
          {isUploading ? (
            <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
          ) : (
            <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
              isDragOver ? 'bg-indigo-100' : 'bg-gray-100'
            }`}>
              <Upload className={`w-7 h-7 ${isDragOver ? 'text-indigo-600' : 'text-gray-500'}`} />
            </div>
          )}

          {isUploading ? (
            <div>
              <p className="text-sm font-medium text-indigo-600">Analyzing your model...</p>
              <p className="text-xs text-gray-500 mt-1">Calculating volume and dimensions</p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-semibold text-gray-700">
                {isDragOver ? 'Drop your file here' : 'Drag & drop your 3D model'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                or <span className="text-indigo-600 font-medium">browse files</span>
              </p>
              <p className="text-xs text-gray-400 mt-2">STL, OBJ, 3MF — up to 50MB</p>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
