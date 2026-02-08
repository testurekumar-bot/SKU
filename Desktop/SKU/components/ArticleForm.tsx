import React, { useState } from 'react';
import { ArticleConfig, DEFAULT_COLORS, DEFAULT_SIZES } from '../types';
import { Plus, Trash2, Edit2, Save, X, AlertCircle } from 'lucide-react';

interface ArticleFormProps {
  articles: ArticleConfig[];
  setArticles: React.Dispatch<React.SetStateAction<ArticleConfig[]>>;
}

export const ArticleForm: React.FC<ArticleFormProps> = ({ articles, setArticles }) => {
  const [editingId, setEditingId] = useState<string | null>(null);

  // Local state for the row being edited
  const [tempConfig, setTempConfig] = useState<ArticleConfig | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  // State to handle raw input for arrays (colors/sizes) to allow trailing commas while typing
  const [rawInput, setRawInput] = useState<{ colors: string; sizes: string }>({ colors: '', sizes: '' });

  const startEdit = (article: ArticleConfig) => {
    setEditingId(article.id);
    setTempConfig({ ...article });
    setRawInput({
        colors: article.colors.join(', '),
        sizes: article.sizes.join(', ')
    });
    setErrorMsg(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setTempConfig(null);
    setErrorMsg(null);
  };

  const checkDuplicate = (artNo: number, currentId: string) => {
    return articles.some(a => a.articleNo === artNo && a.id !== currentId);
  };

  const saveEdit = () => {
    if (tempConfig) {
      if (checkDuplicate(tempConfig.articleNo, tempConfig.id)) {
        setErrorMsg("Duplicate Article No!");
        return;
      }
      setArticles(prev => prev.map(a => a.id === tempConfig.id ? tempConfig : a));
      setEditingId(null);
      setTempConfig(null);
      setErrorMsg(null);
    }
  };

  const deleteArticle = (id: string) => {
    setArticles(prev => prev.filter(a => a.id !== id));
  };

  // Safe ID generator that works in non-secure contexts (http) where crypto.randomUUID might be undefined
  const generateId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    // Simple fallback
    return `art_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  };

  const addArticle = () => {
    const existingNumbers = new Set(articles.map(a => a.articleNo));
    let nextNum = 1;
    while (existingNumbers.has(nextNum)) {
      nextNum++;
    }

    const newArticle: ArticleConfig = {
      id: generateId(),
      articleNo: nextNum,
      productName: 'New Blazer Style',
      category: 'Blazer',
      fabricName: 'Cotton',
      fabricCode: 'CO',
      colors: [...DEFAULT_COLORS],
      sizes: [...DEFAULT_SIZES],
      sellerName: '',
      sellerCode: '',
      costPrice: '',
      sellingPrice: '',
      active: true,
    };
    setArticles(prev => [...prev, newArticle]);
    // Automatically start editing the new article
    setEditingId(newArticle.id);
    setTempConfig(newArticle);
    setRawInput({
        colors: newArticle.colors.join(', '),
        sizes: newArticle.sizes.join(', ')
    });
  };

  const handleRawInputChange = (field: 'colors' | 'sizes', val: string) => {
    setRawInput(prev => ({ ...prev, [field]: val }));
    
    if (tempConfig) {
        // Parse the input to update the actual config, but don't filter immediately in the UI to allow typing
        const items = val.split(',').map(c => c.trim().toUpperCase()).filter(c => c !== '');
        setTempConfig({ ...tempConfig, [field]: items });
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-lg">
        <div>
            <h2 className="text-lg font-semibold text-gray-800">Configuration</h2>
            <p className="text-sm text-gray-500">Edit all article details, variants, and pricing.</p>
        </div>
        <button
          onClick={addArticle}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm transition-colors shadow-sm"
        >
          <Plus size={16} />
          Add Article
        </button>
      </div>
      
      <div className="p-0 overflow-x-auto">
        <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-gray-50 text-gray-600 border-b">
                <tr>
                    <th className="px-4 py-3 font-medium w-24">Art. No</th>
                    <th className="px-4 py-3 font-medium w-32">Category</th>
                    <th className="px-4 py-3 font-medium min-w-[160px]">Product Name</th>
                    <th className="px-4 py-3 font-medium w-32">Fabric</th>
                    {/* Removed Fabric Code Column */}
                    <th className="px-4 py-3 font-medium w-40">Colors</th>
                    <th className="px-4 py-3 font-medium w-40">Sizes</th>
                    <th className="px-4 py-3 font-medium w-32">Seller Name</th>
                    <th className="px-4 py-3 font-medium w-24">Seller Code</th>
                    <th className="px-4 py-3 font-medium w-24">Cost</th>
                    <th className="px-4 py-3 font-medium w-24">Sell Price</th>
                    <th className="px-4 py-3 font-medium text-right w-24 sticky right-0 bg-gray-50 shadow-[-10px_0_10px_-5px_rgba(0,0,0,0.05)]">Actions</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {articles.map(article => {
                    const isEditing = editingId === article.id;
                    const data = isEditing && tempConfig ? tempConfig : article;

                    return (
                        <tr key={article.id} className={`group ${isEditing ? 'bg-blue-50/30' : 'hover:bg-gray-50'}`}>
                            {/* Article No */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-1">
                                            <span className="text-gray-400 font-mono text-xs">GT</span>
                                            <input 
                                                type="number" 
                                                className={`border rounded px-1 py-1 w-20 text-sm font-mono focus:ring-2 outline-none ${errorMsg ? 'border-red-400 focus:ring-red-200' : 'border-blue-300 focus:ring-blue-500'}`}
                                                value={data.articleNo} 
                                                onChange={e => {
                                                    const val = parseInt(e.target.value) || 0;
                                                    setTempConfig({...data, articleNo: val});
                                                    if(checkDuplicate(val, data.id)) setErrorMsg("Duplicate");
                                                    else setErrorMsg(null);
                                                }}
                                            />
                                        </div>
                                        {errorMsg && <span className="text-[10px] text-red-600 flex items-center gap-1 mt-1"><AlertCircle size={10}/> {errorMsg}</span>}
                                    </div>
                                ) : (
                                    <div className="font-mono font-bold text-gray-700">
                                        GT{data.articleNo.toString().padStart(5, '0')}
                                    </div>
                                )}
                            </td>

                            {/* Category */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        className="border border-blue-300 rounded px-2 py-1 w-full text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                        value={data.category} 
                                        onChange={e => setTempConfig({...data, category: e.target.value})}
                                        placeholder="Cat."
                                    />
                                ) : <span className="text-gray-900">{data.category}</span>}
                            </td>

                            {/* Product Name */}
                             <td className="px-4 py-3">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        className="border border-blue-300 rounded px-2 py-1 w-full text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                        value={data.productName} 
                                        onChange={e => setTempConfig({...data, productName: e.target.value})}
                                        placeholder="Product Name"
                                    />
                                ) : <span className="text-gray-900 font-medium">{data.productName}</span>}
                            </td>

                            {/* Fabric Name - Auto-updates Fabric Code */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        className="border border-blue-300 rounded px-2 py-1 w-full text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                        value={data.fabricName} 
                                        onChange={e => {
                                            const val = e.target.value;
                                            const code = val.substring(0, 2).toUpperCase() || 'XX';
                                            setTempConfig({...data, fabricName: val, fabricCode: code});
                                        }} 
                                        placeholder="Fabric"
                                    />
                                ) : data.fabricName}
                            </td>

                            {/* Removed Fabric Code Input Cell */}

                            {/* Colors */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        className="border border-blue-300 rounded px-2 py-1 w-full text-sm uppercase focus:ring-2 focus:ring-blue-500 outline-none" 
                                        value={rawInput.colors} 
                                        onChange={e => handleRawInputChange('colors', e.target.value)} 
                                        placeholder="BLK, NVY..."
                                    />
                                ) : (
                                    <div className="flex gap-1 flex-wrap max-w-[150px]">
                                        {data.colors.slice(0, 3).map(c => (
                                            <span key={c} className="text-[10px] bg-gray-100 px-1 rounded border border-gray-200">{c}</span>
                                        ))}
                                        {data.colors.length > 3 && <span className="text-[10px] text-gray-400">+{data.colors.length - 3}</span>}
                                    </div>
                                )}
                            </td>

                            {/* Sizes */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        className="border border-blue-300 rounded px-2 py-1 w-full text-sm uppercase focus:ring-2 focus:ring-blue-500 outline-none" 
                                        value={rawInput.sizes} 
                                        onChange={e => handleRawInputChange('sizes', e.target.value)} 
                                        placeholder="34, 36, 38..."
                                    />
                                ) : (
                                    <div className="flex gap-1 flex-wrap max-w-[150px]">
                                        {data.sizes.slice(0, 4).map(s => (
                                            <span key={s} className="text-[10px] bg-blue-50 text-blue-700 px-1 rounded border border-blue-100">{s}</span>
                                        ))}
                                        {data.sizes.length > 4 && <span className="text-[10px] text-gray-400">+{data.sizes.length - 4}</span>}
                                    </div>
                                )}
                            </td>

                            {/* Seller Name */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        className="border border-blue-300 rounded px-2 py-1 w-full text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                        value={data.sellerName} 
                                        onChange={e => setTempConfig({...data, sellerName: e.target.value})} 
                                        placeholder="Seller Name"
                                    />
                                ) : <span className="text-gray-600 truncate max-w-[100px] block">{data.sellerName || '-'}</span>}
                            </td>

                            {/* Seller Code */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <input 
                                        type="text" 
                                        className="border border-blue-300 rounded px-2 py-1 w-full text-sm uppercase focus:ring-2 focus:ring-blue-500 outline-none" 
                                        value={data.sellerCode} 
                                        onChange={e => setTempConfig({...data, sellerCode: e.target.value})} 
                                        placeholder="CODE"
                                    />
                                ) : <span className="font-mono text-xs">{data.sellerCode || '-'}</span>}
                            </td>

                            {/* Cost */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <div className="relative">
                                        <span className="absolute left-2 top-1.5 text-gray-400 text-xs">₹</span>
                                        <input 
                                            type="number" 
                                            step="0.01"
                                            className="border border-blue-300 rounded pl-5 pr-2 py-1 w-full text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                            value={data.costPrice} 
                                            onChange={e => setTempConfig({...data, costPrice: e.target.value})} 
                                            placeholder="0.00"
                                        />
                                    </div>
                                ) : <span className="text-gray-600">{data.costPrice ? `₹${data.costPrice}` : '-'}</span>}
                            </td>

                            {/* Price */}
                            <td className="px-4 py-3">
                                {isEditing ? (
                                    <div className="relative">
                                        <span className="absolute left-2 top-1.5 text-gray-400 text-xs">₹</span>
                                        <input 
                                            type="number" 
                                            step="0.01"
                                            className="border border-blue-300 rounded pl-5 pr-2 py-1 w-full text-sm focus:ring-2 focus:ring-blue-500 outline-none" 
                                            value={data.sellingPrice} 
                                            onChange={e => setTempConfig({...data, sellingPrice: e.target.value})} 
                                            placeholder="0.00"
                                        />
                                    </div>
                                ) : <span className="font-medium text-green-700">{data.sellingPrice ? `₹${data.sellingPrice}` : '-'}</span>}
                            </td>

                            {/* Actions */}
                            <td className="px-4 py-3 text-right sticky right-0 bg-white group-hover:bg-gray-50 shadow-[-10px_0_10px_-5px_rgba(0,0,0,0.05)]">
                                <div className="flex items-center justify-end gap-2">
                                    {isEditing ? (
                                        <>
                                            <button onClick={saveEdit} disabled={!!errorMsg} className={`text-white p-1.5 rounded shadow-sm transition-colors ${errorMsg ? 'bg-gray-300 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700'}`} title="Save"><Save size={16} /></button>
                                            <button onClick={cancelEdit} className="text-gray-600 hover:bg-gray-200 p-1.5 rounded transition-colors" title="Cancel"><X size={16} /></button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => startEdit(article)} className="text-blue-600 hover:bg-blue-50 p-1.5 rounded transition-colors" title="Edit"><Edit2 size={16} /></button>
                                            <button onClick={() => deleteArticle(article.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded transition-colors" title="Delete"><Trash2 size={16} /></button>
                                        </>
                                    )}
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
      </div>
    </div>
  );
};