import React, { useRef, useState } from 'react';

const readDirectoryEntry = (entry, pathPrefix = '') => {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file((file) => {
        if (pathPrefix) {
          try {
            Object.defineProperty(file, '_relativePath', {
              value: `${pathPrefix}${file.name}`,
              configurable: true,
            });
          } catch (_) {
            file._relativePath = `${pathPrefix}${file.name}`;
          }
        }
        resolve([file]);
      }, () => resolve([]));
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      const allEntries = [];
      const readBatch = () => {
        reader.readEntries(async (entries) => {
          if (!entries.length) {
            const nested = await Promise.all(
              allEntries.map((child) => readDirectoryEntry(child, `${pathPrefix}${entry.name}/`))
            );
            resolve(nested.flat());
          } else {
            allEntries.push(...entries);
            readBatch();
          }
        }, () => resolve([]));
      };
      readBatch();
    } else {
      resolve([]);
    }
  });
};

const UploadPortal = ({ onFilesSelected, disabled = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const zipInputRef = useRef(null);
  const folderInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (disabled) return;

    const items = e.dataTransfer?.items;
    if (items && items.length > 0 && typeof items[0].webkitGetAsEntry === 'function') {
      const entries = Array.from(items)
        .map((item) => item.webkitGetAsEntry())
        .filter(Boolean);
      const hasDirectory = entries.some((entry) => entry.isDirectory);
      if (hasDirectory) {
        const collected = (await Promise.all(entries.map((entry) => readDirectoryEntry(entry)))).flat();
        if (collected.length > 0) {
          onFilesSelected(collected, { isFolder: true });
        }
        return;
      }
    }
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const filesArray = Array.from(e.dataTransfer.files);
      onFilesSelected(filesArray);
    }
  };

  const handleFileInputChange = (e, options = {}) => {
    const t0 = performance.now();
    console.log(`[IOS PICKER] change event received at ${t0.toFixed(1)}ms`);
    
    if (e.target.files && e.target.files.length > 0) {
      console.log(`[IOS PICKER] FileList received (count: ${e.target.files.length})`);
      
      const t1 = performance.now();
      const filesArray = Array.from(e.target.files);
      const t2 = performance.now();
      console.log(`[IOS PICKER] Array.from completed at ${t2.toFixed(1)}ms (took ${(t2 - t1).toFixed(1)}ms)`);
      
      onFilesSelected(filesArray, options);
      
      const t3 = performance.now();
      console.log(`[IOS PICKER] handler completed at ${t3.toFixed(1)}ms (total JS time: ${(t3 - t0).toFixed(1)}ms)`);
    }
  };

  const handleButtonClick = (e) => {
    e.stopPropagation();
    if (!disabled && fileInputRef.current) {
      fileInputRef.current.value = ''; // Reset BEFORE opening picker
      fileInputRef.current.click();
    }
  };

  const handleZipButtonClick = (e) => {
    e.stopPropagation();
    if (!disabled && zipInputRef.current) {
      zipInputRef.current.value = '';
      zipInputRef.current.click();
    }
  };

  const handleFolderButtonClick = (e) => {
    e.stopPropagation();
    if (!disabled && folderInputRef.current) {
      folderInputRef.current.value = '';
      folderInputRef.current.click();
    }
  };

  return (
    <>
      <input 
        type="file" 
        multiple
        className="hidden" 
        ref={fileInputRef}
        onChange={(e) => handleFileInputChange(e)}
      />
      <input
        type="file"
        multiple
        accept=".zip,.rar,.7z,.tar,.gz,application/zip,application/x-zip-compressed"
        className="hidden"
        ref={zipInputRef}
        onChange={(e) => handleFileInputChange(e)}
      />
      <input
        type="file"
        multiple
        webkitdirectory=""
        directory=""
        className="hidden"
        ref={folderInputRef}
        onChange={(e) => handleFileInputChange(e, { isFolder: true })}
      />
      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="w-full"
      >
        <div 
          className={`relative overflow-hidden min-h-[260px] md:min-h-[300px] flex flex-col items-center justify-center text-center transition-all duration-300 rounded-[24px] border-2 border-dashed ${
            isDragging 
              ? 'border-[#5BA5A5]/40 bg-[#5BA5A5]/[0.05] shadow-[0_0_30px_rgba(91,165,165,0.1)_inset]' 
              : 'border-white/[0.1] bg-white/[0.02] hover:border-white/[0.2] hover:bg-white/[0.03] backdrop-blur-md shadow-[inset_0_0_20px_rgba(255,255,255,0.01)]'
          }`}
        >
          {/* Subtle sweeping light effect */}
          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] to-transparent pointer-events-none rounded-[24px]"></div>
          
          <div className="relative z-10 mb-5 flex items-center justify-center rounded-full p-[1.5px] bg-gradient-to-br from-[#5BA5A5]/50 to-transparent">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-[#090A0A] border border-white/[0.08] shadow-[0_4px_20px_rgba(0,0,0,0.2)_inset_0_1px_0_rgba(255,255,255,0.05)]">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 16V8M12 8L8.5 11.5M12 8L15.5 11.5" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M4 16.5C4 18.433 5.567 20 7.5 20H16.5C18.433 20 20 18.433 20 16.5" stroke="#9CA3AF" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
          
          <h3 className="relative z-10 text-[17px] font-medium text-[#F3F4F6] mb-1.5 tracking-tight">
            {isDragging ? 'Drop files here' : 'Upload your files'}
          </h3>
          
          {!isDragging && (
            <p className="text-[13px] text-[#9CA3AF] mb-6">
              Drag and drop them here
            </p>
          )}

          <div className="flex items-center w-full max-w-[200px] mb-6 opacity-20">
            <div className="flex-grow border-t border-white/[0.05]"></div>
            <span className="mx-4 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wider">or</span>
            <div className="flex-grow border-t border-white/[0.05]"></div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 px-4 mb-4">
            <button 
              type="button"
              onClick={handleButtonClick}
              disabled={disabled}
              className="px-7 py-3 rounded-xl bg-white text-[#090A0A] font-medium text-[13px] hover:bg-white/90 active:scale-[0.98] transition-all shadow-[0_2px_12px_rgba(255,255,255,0.08)] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Browse files
            </button>

            <button
              type="button"
              onClick={handleZipButtonClick}
              disabled={disabled}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/[0.06] border border-white/[0.12] text-[#F3F4F6] font-medium text-[13px] hover:bg-white/[0.12] hover:border-white/[0.2] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 8v13H3V8" />
                <path d="M1 3h22v5H1z" />
                <path d="M10 12h4" />
              </svg>
              Browse ZIP
            </button>

            <button
              type="button"
              onClick={handleFolderButtonClick}
              disabled={disabled}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#5BA5A5]/15 border border-[#5BA5A5]/35 text-[#8CE0E0] font-medium text-[13px] hover:bg-[#5BA5A5]/25 hover:border-[#5BA5A5]/50 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              Select Folder
            </button>
          </div>
          
          <p className="text-[12px] text-[#6B7280] px-4">
            Photos, videos, ZIP archives, folders &amp; documents of any size
          </p>
        </div>
      </div>
    </>
  );
};

export default UploadPortal;
