import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { ClipboardCopy, FileSpreadsheet, Info, CheckCircle2, Download, Table2, Save, Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { ArticleConfig, GeneratedSkuRow, DEFAULT_SIZES, DEFAULT_COLORS } from './types';
import { SkuTable } from './components/SkuTable';
import { ArticleForm } from './components/ArticleForm';

// --- MOCK SERVER API (Simulates a Backend using LocalStorage) ---
const MockServer = {
  get: async (): Promise<ArticleConfig[] | null> => {
    return new Promise((resolve) => {
      // Simulate network latency
      setTimeout(() => {
        const data = localStorage.getItem('gt_blazer_data');
        resolve(data ? JSON.parse(data) : null);
      }, 600);
    });
  },
  save: async (data: ArticleConfig[]): Promise<boolean> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        localStorage.setItem('gt_blazer_data', JSON.stringify(data));
        resolve(true);
      }, 600); // Simulate network latency
    });
  }
};

// Helper for barcode generation
function getAsciiSum(str: string): number {
  return str.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

// Helper to generate Product Code (A00001 -> A99999 -> B00001 ...)
function generateProductCode(index: number): string {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const cycle = 99999; 
  const letterIndex = Math.floor(index / cycle);
  const number = (index % cycle) + 1;
  
  const char = letters[letterIndex % letters.length]; 
  
  return `${char}${number.toString().padStart(5, '0')}`;
}

// 12+ Digits Barcode Logic (Modified for 5-digit Article No)
// Prefix(1) + Article(5) + Size(2) + Fabric(2) + Color(2) + Padding(1) + Check(1) = 14 digits
function generateBarcode(articleNo: number, size: string, fabricCode: string, color: string): string {
  const prefix = "8";
  // Updated to 5 digits for Article No
  const artPart = articleNo.toString().padStart(5, '0');
  const sizePart = size.toString().slice(0, 2).padStart(2, '0'); 
  const fabricPart = (getAsciiSum(fabricCode) % 99).toString().padStart(2, '0');
  const colorPart = (getAsciiSum(color) % 99).toString().padStart(2, '0');
  
  const raw = `${prefix}${artPart}${sizePart}${fabricPart}${colorPart}0`; 
  
  let sum = 0;
  for (let i = 0; i < raw.length; i++) {
    sum += parseInt(raw[i]);
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  
  return `${raw}${checkDigit}`;
}

// Initial Seed Data (Fallback ONLY if server returns null/never visited)
const INITIAL_DATA: ArticleConfig[] = Array.from({ length: 5 }, (_, i) => {
  const num = i + 1;
  return {
    id: `init-${num}`,
    articleNo: num,
    productName: 'Classic Fit Blazer',
    category: 'Blazer',
    fabricName: 'Cotton',
    fabricCode: 'CO',
    colors: [...DEFAULT_COLORS],
    sizes: [...DEFAULT_SIZES],
    sellerName: 'GT Fashion',
    sellerCode: 'GT001',
    costPrice: '45.00',
    sellingPrice: '120.00',
    active: true
  };
});

function App() {
  const [articles, setArticles] = useState<ArticleConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');
  
  // Server/Save State
  const [isAutoSave, setIsAutoSave] = useState<boolean>(() => {
    return localStorage.getItem('gt_autosave') === 'true';
  });
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  
  // Ref to prevent auto-save on initial load
  const isFirstRender = useRef(true);
  const saveTimeoutRef = useRef<number | null>(null);

  // 1. Load Data from "Server" on Mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const data = await MockServer.get();
        // IMPORTANT: Check for null specifically. 
        // If data is [], it means user deleted everything and saved, so we should show empty list.
        // If data is null, it means it's a fresh session, show INITIAL_DATA.
        if (data !== null) {
          setArticles(data);
        } else {
          setArticles(INITIAL_DATA);
        }
      } catch (err) {
        console.error("Failed to load", err);
        setArticles(INITIAL_DATA);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // 2. Handle Manual Save
  const handleManualSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    await MockServer.save(articles);
    setLastSaved(new Date());
    setUnsavedChanges(false);
    setIsSaving(false);
  };

  // 3. Handle Auto-Save Logic
  useEffect(() => {
    if (loading) return; // Don't save while loading
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    setUnsavedChanges(true);

    if (isAutoSave) {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }

      // Debounce save (wait 1.5s after last change)
      saveTimeoutRef.current = window.setTimeout(async () => {
        setIsSaving(true);
        await MockServer.save(articles);
        setLastSaved(new Date());
        setUnsavedChanges(false);
        setIsSaving(false);
      }, 1500);
    }
  }, [articles, isAutoSave, loading]);

  // Toggle Auto Save
  const toggleAutoSave = () => {
    const newVal = !isAutoSave;
    setIsAutoSave(newVal);
    localStorage.setItem('gt_autosave', String(newVal));
    // If turning on, trigger a save immediately if dirty
    if (newVal && unsavedChanges) {
      handleManualSave();
    }
  };

  const generatedData: GeneratedSkuRow[] = useMemo(() => {
    const rows: GeneratedSkuRow[] = [];
    const sortedArticles = [...articles].sort((a, b) => a.articleNo - b.articleNo);
    let globalIndex = 0;

    sortedArticles.forEach(article => {
      // Updated to pad 5 digits
      const artNoStr = `GT${article.articleNo.toString().padStart(5, '0')}`;
      
      article.colors.forEach(color => {
        article.sizes.forEach(size => {
          const sku = `${artNoStr}-BLZR-${article.fabricCode}-${color}-${size}`;
          const barcode = generateBarcode(article.articleNo, size, article.fabricCode, color);
          const barcodeDesign = `*${barcode}*`;
          const productCode = generateProductCode(globalIndex);
          globalIndex++;
          
          rows.push({
            productCode: productCode,
            articleNo: artNoStr,
            productName: article.productName,
            category: article.category,
            fabric: article.fabricName,
            color: color,
            size: size,
            sku: sku,
            barcode: barcode,
            barcodeDesign: barcodeDesign,
            sellerName: article.sellerName,
            sellerCode: article.sellerCode,
            costPrice: article.costPrice,
            sellingPrice: article.sellingPrice
          });
        });
      });
    });

    return rows;
  }, [articles]);

  const totalSkus = generatedData.length;

  const handleCopyToClipboard = useCallback(() => {
    const header = "Product Code\tArticle No\tProduct Name\tCategory\tFabric\tColor\tSize\tSKU\tBarcode\tBarcode Design\tSeller Name\tSeller Code\tCost\tSell Price";
    const body = generatedData.map(row => {
        const costStr = row.costPrice ? `₹${row.costPrice}` : '';
        const sellStr = row.sellingPrice ? `₹${row.sellingPrice}` : '';
        return `${row.productCode}\t${row.articleNo}\t${row.productName}\t${row.category}\t${row.fabric}\t${row.color}\t${row.size}\t${row.sku}\t${row.barcode}\t${row.barcodeDesign}\t${row.sellerName}\t${row.sellerCode}\t${costStr}\t${sellStr}`;
    }).join('\n');
    
    const fullText = `${header}\n${body}`;

    navigator.clipboard.writeText(fullText).then(() => {
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    });
  }, [generatedData]);

  const handleDownloadCSV = () => {
    const header = "Product Code,Article No,Product Name,Category,Fabric,Color,Size,SKU,Barcode,Barcode Design,Seller Name,Seller Code,Cost,Sell Price";
    const body = generatedData.map(row => {
        const costStr = row.costPrice ? `₹${row.costPrice}` : '';
        const sellStr = row.sellingPrice ? `₹${row.sellingPrice}` : '';
        return `${row.productCode},${row.articleNo},"${row.productName}",${row.category},${row.fabric},${row.color},${row.size},${row.sku},${row.barcode},"${row.barcodeDesign}","${row.sellerName}",${row.sellerCode},"${costStr}","${sellStr}"`;
    }).join('\n');
    
    const csvContent = `data:text/csv;charset=utf-8,${header}\n${body}`;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "gt_blazer_skus.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadChart = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const width = 1600;
    const height = 2600; 
    canvas.width = width;
    canvas.height = height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SKU & Barcode Logic Architecture', width / 2, 100);

    ctx.fillStyle = '#64748b';
    ctx.font = '32px sans-serif';
    ctx.fillText('Project: GT Blazer Collection', width / 2, 160);

    const drawBox = (x: number, y: number, w: number, h: number, title: string, example: string, color: string) => {
        ctx.fillStyle = 'rgba(0,0,0,0.1)'; 
        ctx.fillRect(x + 5, y + 5, w, h);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, x + w/2, y + 40);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 32px monospace';
        ctx.fillText(example, x + w/2, y + h - 30);
    };

    let currentY = 250;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('1. Product Code Sequence', 100, currentY);
    
    currentY += 60;
    const boxH = 120;
    const pcW = 300;
    const pcGap = 60;
    const pcTotalW = pcW * 2 + pcGap;
    const pcStartX = (width - pcTotalW) / 2;

    drawBox(pcStartX, currentY, pcW, boxH, 'Sequence Start', 'A00001', '#8b5cf6');
    ctx.beginPath();
    ctx.moveTo(pcStartX + pcW + 10, currentY + boxH/2);
    ctx.lineTo(pcStartX + pcW + pcGap - 10, currentY + boxH/2);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.stroke();
    drawBox(pcStartX + pcW + pcGap, currentY, pcW, boxH, 'Next Sequence', 'A00002...', '#8b5cf6');

    currentY += 200;
    ctx.fillStyle = '#1f2937';
    ctx.fillText('2. SKU Structure', 100, currentY);
    
    currentY += 60;
    const boxW = 220;
    const gap = 40;
    const totalW = (boxW * 5) + (gap * 4);
    const startX = (width - totalW) / 2;

    drawBox(startX, currentY, boxW, boxH, 'Article ID', 'GT00001', '#2563eb');
    drawBox(startX + boxW + gap, currentY, boxW, boxH, 'Category', 'BLZR', '#0ea5e9');
    drawBox(startX + (boxW + gap) * 2, currentY, boxW, boxH, 'Fabric Code', 'CO', '#0d9488');
    drawBox(startX + (boxW + gap) * 3, currentY, boxW, boxH, 'Color', 'BLK', '#4b5563');
    drawBox(startX + (boxW + gap) * 4, currentY, boxW, boxH, 'Size', '34', '#d97706');

    currentY += boxH + 20;
    ctx.beginPath();
    ctx.moveTo(width/2, currentY);
    ctx.lineTo(width/2, currentY + 60);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.stroke();

    currentY += 80;
    const resW = 800;
    const resH = 120;
    const resX = (width - resW) / 2;
    ctx.fillStyle = '#eff6ff';
    ctx.fillRect(resX, currentY, resW, resH);
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 3;
    ctx.strokeRect(resX, currentY, resW, resH);
    ctx.fillStyle = '#2563eb';
    ctx.font = 'bold 60px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GT00001-BLZR-CO-BLK-34', width/2, currentY + 80);

    currentY += 200;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1f2937';
    ctx.fillText('3. Barcode Structure (Logic Updated for 5-digit ID)', 100, currentY);

    currentY += 60;
    const bW = 200;
    const bGap = 20;
    const bTotalW = (bW * 5) + (bGap * 4);
    const bStartX = (width - bTotalW) / 2;
    
    drawBox(bStartX, currentY, bW, boxH, 'Prefix', '8', '#be185d');
    drawBox(bStartX + bW + bGap, currentY, bW, boxH, 'Article', '00001', '#2563eb');
    drawBox(bStartX + (bW + bGap)*2, currentY, bW, boxH, 'Size', '34', '#d97706');
    drawBox(bStartX + (bW + bGap)*3, currentY, bW, boxH, 'Var. Hash', 'XX...', '#7e22ce'); 
    drawBox(bStartX + (bW + bGap)*4, currentY, bW, boxH, 'Checksum', 'X', '#059669');

    currentY += boxH + 20;
    ctx.beginPath();
    ctx.moveTo(width/2, currentY);
    ctx.lineTo(width/2, currentY + 60);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 4;
    ctx.stroke();

    currentY += 80;
    ctx.fillStyle = '#fdf2f8';
    ctx.fillRect(resX, currentY, resW, resH);
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 3;
    ctx.strokeRect(resX, currentY, resW, resH);
    ctx.fillStyle = '#be185d';
    ctx.font = 'bold 60px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('80000134XXXXX', width/2, currentY + 80);

    const link = document.createElement('a');
    link.download = 'GT-SKU-Barcode-Logic.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 pb-20">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col xl:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 w-full xl:w-auto">
            <div className="bg-blue-600 p-2 rounded-lg">
              <FileSpreadsheet className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold leading-tight">GT SKU Generator</h1>
              <p className="text-xs text-gray-500">Excel-Ready Data Export</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto justify-end">
            
            {/* Server Controls */}
            <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200 mr-2">
                <button 
                  onClick={toggleAutoSave}
                  className={`flex items-center gap-2 px-2 py-1 rounded text-xs font-medium transition-colors ${isAutoSave ? 'text-green-700 bg-green-100' : 'text-gray-500 hover:text-gray-700'}`}
                  title={isAutoSave ? "Auto-Save Enabled" : "Click to enable Auto-Save"}
                >
                    {isAutoSave ? <Cloud size={14} /> : <CloudOff size={14} />}
                    <span>{isAutoSave ? "Auto ON" : "Auto OFF"}</span>
                </button>
                <div className="h-4 w-px bg-gray-300 mx-1"></div>
                <button 
                   onClick={handleManualSave}
                   disabled={isSaving || (!unsavedChanges && !isAutoSave)}
                   className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all shadow-sm 
                   ${isSaving 
                     ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                     : unsavedChanges 
                        ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-100' 
                        : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                >
                    {isSaving ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
                    <span>{isSaving ? 'Saving...' : unsavedChanges ? 'Save Changes' : 'Saved'}</span>
                </button>
            </div>

             <div className="hidden lg:flex flex-col items-end mr-2">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total SKUs</span>
                <span className="text-2xl font-bold text-blue-600">{totalSkus.toLocaleString()}</span>
             </div>

            <button
              onClick={handleDownloadChart}
              className="flex items-center gap-2 px-3 py-2 rounded-lg font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-900 transition-all shadow-sm active:scale-95 text-sm"
              title="Download Logic Diagram Image"
            >
              <Download size={18} />
              <span className="hidden sm:inline">Chart</span>
            </button>

            <button
              onClick={handleDownloadCSV}
              className="flex items-center gap-2 px-3 py-2 rounded-lg font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-900 transition-all shadow-sm active:scale-95 text-sm"
              title="Download as CSV file"
            >
              <Table2 size={18} />
              <span className="hidden sm:inline">CSV</span>
            </button>

            <button
              onClick={handleCopyToClipboard}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all shadow-md active:scale-95 text-sm ${
                copyStatus === 'copied' 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : 'bg-gray-900 hover:bg-black text-white'
              }`}
            >
              {copyStatus === 'copied' ? <CheckCircle2 size={18} /> : <ClipboardCopy size={18} />}
              {copyStatus === 'copied' ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <RefreshCw size={32} className="animate-spin mb-4 text-blue-500" />
                <p>Loading your configuration from server...</p>
            </div>
        ) : (
            <>
                {/* Info Banner */}
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 mb-8 flex items-start gap-3">
                  <Info className="text-blue-600 shrink-0 mt-0.5" size={20} />
                  <div className="text-sm text-blue-900">
                    <p className="font-semibold mb-1">System Status: {isAutoSave ? <span className="text-green-600">Auto-Save Active</span> : <span className="text-orange-600">Manual Save Mode</span>}</p>
                    <ul className="list-disc list-inside space-y-1 text-blue-800/80">
                      <li>Use the toggle in the top right to switch between Auto-Save and Manual Save.</li>
                      <li>Edit <strong>Product Name</strong>, <strong>Fabric</strong>, <strong>Colors</strong> and <strong>Sizes</strong>.</li>
                      <li>Article Numbers (e.g., GT00001) must be unique.</li>
                      <li>System generates <strong>SKUs</strong> and <strong>14-digit Barcodes</strong> automatically.</li>
                    </ul>
                  </div>
                </div>

                {/* Configuration Section */}
                <ArticleForm articles={articles} setArticles={setArticles} />

                {/* Results Preview */}
                <div className="space-y-3">
                    <div className="flex justify-between items-end px-1">
                        <h2 className="text-lg font-semibold text-gray-800">Generated Preview</h2>
                        <span className="text-sm text-gray-500 italic">Showing {totalSkus} rows</span>
                    </div>
                    <SkuTable data={generatedData} />
                </div>
            </>
        )}

      </main>
    </div>
  );
}

export default App;