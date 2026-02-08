import React from 'react';
import { GeneratedSkuRow } from '../types';

interface SkuTableProps {
  data: GeneratedSkuRow[];
}

export const SkuTable: React.FC<SkuTableProps> = ({ data }) => {
  if (data.length === 0) {
    return (
      <div className="p-12 text-center text-gray-500 bg-white rounded-lg border border-gray-200 shadow-sm">
        <p>No SKUs generated. Add articles to the configuration to begin.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 shadow-sm bg-white">
      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-6 py-3 border-b bg-gray-100 text-blue-800">Product Code</th>
              <th className="px-6 py-3 border-b">Article No</th>
              <th className="px-6 py-3 border-b">Product Name</th>
              <th className="px-6 py-3 border-b">Category</th>
              <th className="px-6 py-3 border-b">Fabric</th>
              <th className="px-6 py-3 border-b">Color</th>
              <th className="px-6 py-3 border-b">Size</th>
              <th className="px-6 py-3 border-b">SKU</th>
              <th className="px-6 py-3 border-b bg-gray-100">Barcode</th>
              <th className="px-6 py-3 border-b bg-gray-100">Barcode Design</th>
              {/* New Columns */}
              <th className="px-6 py-3 border-b border-l border-gray-200 bg-gray-50">Seller Name</th>
              <th className="px-6 py-3 border-b bg-gray-50">Seller Code</th>
              <th className="px-6 py-3 border-b bg-gray-50">Cost</th>
              <th className="px-6 py-3 border-b bg-gray-50">Sell Price</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {data.map((row, index) => (
              <tr key={row.sku} className={index % 2 === 0 ? 'bg-white hover:bg-blue-50' : 'bg-gray-50 hover:bg-blue-50'}>
                <td className="px-6 py-2 font-bold text-blue-700 bg-blue-50/50 border-r border-blue-100">{row.productCode}</td>
                <td className="px-6 py-2 font-medium text-gray-900">{row.articleNo}</td>
                <td className="px-6 py-2">{row.productName}</td>
                <td className="px-6 py-2">{row.category}</td>
                <td className="px-6 py-2">{row.fabric}</td>
                <td className="px-6 py-2">
                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                    {row.color}
                  </span>
                </td>
                <td className="px-6 py-2">{row.size}</td>
                <td className="px-6 py-2 font-mono text-gray-700 select-all cursor-text">
                  {row.sku}
                </td>
                <td className="px-6 py-2 font-mono text-blue-600 font-bold select-all cursor-text tracking-wider">
                  {row.barcode}
                </td>
                <td className="px-6 py-0 text-gray-800 select-all cursor-text">
                  <span 
                    className="text-4xl" 
                    style={{ fontFamily: '"Libre Barcode 39", cursive' }}
                    title={row.barcodeDesign}
                  >
                    {row.barcodeDesign}
                  </span>
                </td>
                {/* New Columns */}
                <td className="px-6 py-2 border-l border-gray-200 text-gray-700">{row.sellerName}</td>
                <td className="px-6 py-2 font-mono text-xs text-gray-500">{row.sellerCode}</td>
                <td className="px-6 py-2 text-gray-600">{row.costPrice ? `₹${row.costPrice}` : ''}</td>
                <td className="px-6 py-2 font-medium text-green-700">{row.sellingPrice ? `₹${row.sellingPrice}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="bg-gray-50 px-6 py-3 border-t text-xs text-gray-500 flex justify-between">
        <span>Total Rows: {data.length}</span>
        <span>Showing all generated records</span>
      </div>
    </div>
  );
};