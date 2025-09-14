import React, { useState, useRef, useCallback } from 'react';
import { UploadIcon, PaperclipIcon, TrashIcon } from './icons';

interface FileUploadProps {
  onFilesUpdate: (files: File[]) => void;
}

interface FilePreview {
  file: File;
  url: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFilesUpdate }) => {
  const [previews, setPreviews] = useState<FilePreview[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((newFiles: FileList | null) => {
    if (!newFiles) return;

    const filesArray = Array.from(newFiles).filter(file => file.type.startsWith('image/'));
    const newPreviews: FilePreview[] = [];
    
    let processedCount = 0;
    filesArray.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        newPreviews.push({ file, url: reader.result as string });
        processedCount++;
        if (processedCount === filesArray.length) {
            setPreviews(prev => {
                const updatedPreviews = [...prev, ...newPreviews];
                onFilesUpdate(updatedPreviews.map(p => p.file));
                return updatedPreviews;
            });
        }
      };
      reader.readAsDataURL(file);
    });
  }, [onFilesUpdate]);


  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(event.target.files);
    // Reset file input to allow selecting the same file again
    if(event.target) event.target.value = '';
  };

  const removeFile = (fileName: string) => {
    setPreviews(prev => {
        const updatedPreviews = prev.filter(p => p.file.name !== fileName);
        onFilesUpdate(updatedPreviews.map(p => p.file));
        return updatedPreviews;
    });
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    addFiles(event.dataTransfer.files);
  };


  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-2">
        Upload Damaged Area Photos (Multiple Allowed)
      </label>
      <div 
        className="mt-1 flex justify-center items-center px-6 pt-5 pb-6 border-2 border-slate-700 border-dashed rounded-lg cursor-pointer hover:border-cyan-500 transition-colors duration-200 min-h-[16rem] bg-slate-900"
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          multiple
          onChange={handleFileChange}
        />
        {previews.length === 0 ? (
          <div className="space-y-1 text-center">
            <UploadIcon />
            <div className="flex text-sm text-slate-400">
              <p className="pl-1">Click to upload or drag and drop</p>
            </div>
            <p className="text-xs text-slate-500">PNG, JPG, GIF up to 10MB</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
             {previews.map((preview, index) => (
                <div key={index} className="relative group aspect-square">
                    <img src={preview.url} alt={`Preview ${index}`} className="w-full h-full object-cover rounded-md" />
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={(e) => { e.stopPropagation(); removeFile(preview.file.name); }} className="text-white p-2 bg-red-600 rounded-full hover:bg-red-500">
                           <TrashIcon className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            ))}
          </div>
        )}
      </div>
       {previews.length > 0 && (
        <div className="mt-2 text-sm text-slate-400 flex items-center">
          <PaperclipIcon className="w-4 h-4 mr-2" />
          <span>{previews.length} image(s) selected. Click area to add more.</span>
        </div>
      )}
    </div>
  );
};