
import React, { useState } from 'react';
import { StreetData, DistrictData } from '../types';
import { Camera, X, Navigation } from 'lucide-react';

const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
};

export default function StreetForm({ street, districts = [], onSubmit }: { street?: StreetData, districts?: DistrictData[], onSubmit: (s: StreetData) => void }) {
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>(street?.industries || []);
  const [images, setImages] = useState<string[]>(street?.images || []);
  // Removed competitorPrice to match StreetData type definition
  const [form, setForm] = useState<Partial<StreetData>>(street || {
    name: '', districtId: districts[0]?.id || '', flowType: '生活/出行动线都占',
    flowSmoothness: '双向通畅', entryEase: '不绕行，可直接进入', parkingEase: '路边随时停车',
    roadDistance: 2, visibility: '无遮挡', competitorCount: 0
  });

  const INDUSTRIES = ['大型超市', '便利店', '水果店', '熟食店', '药店', '理发店', '烘焙店', '培训机构'];
  const inputClass = "w-full p-4 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none transition focus:border-slate-400 shadow-sm";
  const labelClass = "flex items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1";
  const hintClass = "text-[9px] text-slate-300 font-medium italic mt-1.5 ml-1 block";

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    const compressedImages: string[] = [];
    for (const file of Array.from(files)) {
      try {
        const compressed = await compressImage(file);
        compressedImages.push(compressed);
      } catch (err) {
        console.error("Image compression failed:", err);
      }
    }
    setImages(prev => [...prev, ...compressedImages]);
  };

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      onSubmit({ ...form, industries: selectedIndustries, images, id: street?.id || `str-${Date.now()}`, type: 'street', createdAt: street?.createdAt || Date.now() } as StreetData);
    }} className="space-y-6 pb-20 animate-in fade-in duration-500">
      <div className="bg-white p-10 rounded-[32px] border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4 mb-10">
           <div className="p-3 bg-slate-50 text-slate-400 rounded-xl"><Navigation size={24}/></div>
           <div>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">沿街路段动线测量</h3>
              <p className="text-[10px] font-medium text-slate-300 uppercase tracking-widest mt-0.5">Street Metrics Registry</p>
           </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">
          <div className="lg:col-span-2">
            <label className={labelClass}>关联商圈</label>
            <select required className={inputClass} value={form.districtId} onChange={e => setForm({...form, districtId: e.target.value})}>
              <option value="">选择关联商圈</option>
              {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <span className={hintClass}>商圈背景决定该路段的人口密度天花板</span>
          </div>

          <div className="lg:col-span-2">
            <label className={labelClass}>路段名称</label>
            <input required className="w-full p-4 bg-slate-50 border border-transparent rounded-xl font-bold text-slate-900 outline-none focus:bg-white focus:border-slate-200" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="例如：中山路东段" />
          </div>

          <div><label className={labelClass}>动线情况 (30分)</label>
            <select className={inputClass} value={form.flowType} onChange={e => setForm({...form, flowType: e.target.value as any})}>
              <option value="生活/出行动线都占">生活+出行动线</option>
              <option value="生活/出行动线只占一个">单一动线</option>
              <option value="都不占">都不占</option>
            </select>
            <span className={hintClass}>都占(30), 占一(15), 都不占(0/禁入)</span>
          </div>
          <div><label className={labelClass}>通行通畅度 (12分)</label>
            <select className={inputClass} value={form.flowSmoothness} onChange={e => setForm({...form, flowSmoothness: e.target.value as any})}>
              <option value="双向通畅">双向通畅</option>
              <option value="单向通畅">单向通畅</option>
              <option value="断头路">断头路</option>
            </select>
            <span className={hintClass}>双向(12), 单向(6), 断头路(0/禁入)</span>
          </div>
          <div><label className={labelClass}>进入便利性 (12分)</label>
            <select className={inputClass} value={form.entryEase} onChange={e => setForm({...form, entryEase: e.target.value as any})}>
              <option value="不绕行，可直接进入">不绕行直接进</option>
              <option value="小绕行（≤10 米）">轻微绕行</option>
              <option value="明显绕行">明显绕行</option>
            </select>
            <span className={hintClass}>直接(12), 小绕(6), 明显绕(0/禁入)</span>
          </div>
          <div><label className={labelClass}>停车便利度 (12分)</label>
            <select className={inputClass} value={form.parkingEase} onChange={e => setForm({...form, parkingEase: e.target.value as any})}>
              <option value="路边随时停车">路边随时停</option>
              <option value="停车位充足">固定车位足</option>
              <option value="不方便停车">极其不便</option>
            </select>
            <span className={hintClass}>随时停(12), 车位足(6), 不便(0分)</span>
          </div>
          <div><label className={labelClass}>马路距离 (10分)</label>
            <input type="number" className={inputClass} value={form.roadDistance} onChange={e => setForm({...form, roadDistance: +e.target.value})} />
            <span className={hintClass}>1-3m(10), 3-10m(6), &gt;10m(3分)</span>
          </div>
          <div><label className={labelClass}>可视度/遮挡 (8分)</label>
            <select className={inputClass} value={form.visibility} onChange={e => setForm({...form, visibility: e.target.value as any})}>
              <option value="无遮挡">无任何遮挡</option>
              <option value="轻微遮挡">轻微遮挡</option>
              <option value="严重遮挡">严重遮挡</option>
            </select>
            <span className={hintClass}>无遮挡(8), 轻微(4), 严重(0/禁入)</span>
          </div>
          <div><label className={labelClass}>路段竞品数 (8分)</label>
            <input type="number" className={inputClass} value={form.competitorCount} onChange={e => setForm({...form, competitorCount: +e.target.value})} />
            <span className={hintClass}>1家最佳(8), 0家(4), ≥2家(2分)</span>
          </div>

          <div className="lg:col-span-4">
            <label className={labelClass}>配套丰富度 (8分)</label>
            <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
              {INDUSTRIES.map(ind => (
                <button key={ind} type="button" onClick={() => setSelectedIndustries(prev => prev.includes(ind) ? prev.filter(i => i !== ind) : [...prev, ind])}
                  className={`p-2 rounded-lg text-[9px] font-bold border transition-all ${selectedIndustries.includes(ind) ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-400 border-slate-100'}`}>{ind}</button>
              ))}
            </div>
            <span className={hintClass}>≥6类(8), 4-5类(4), ≤2类(0分)</span>
          </div>

          <div className="lg:col-span-4">
            <label className={labelClass}>路段实景照片 (Street Evidence)</label>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide mt-2">
              {images.map((img, idx) => (
                <div key={idx} className="relative w-32 aspect-square shrink-0 rounded-2xl overflow-hidden group shadow-sm border border-slate-50">
                  <img src={img} className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setImages(prev => prev.filter((_, i) => i !== idx))} className="absolute top-1 right-1 p-1 bg-black/40 text-white rounded-full opacity-0 group-hover:opacity-100 transition"><X size={12}/></button>
                </div>
              ))}
              <label className="w-32 aspect-square shrink-0 rounded-2xl border-2 border-dashed border-slate-100 flex flex-col items-center justify-center cursor-pointer text-slate-300 hover:bg-slate-50 transition">
                <Camera size={20} />
                <input type="file" multiple accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
            <span className={hintClass}>上传路段动线及周边配套环境照片</span>
          </div>
        </div>
      </div>
      <button className="w-full bg-slate-950 text-white font-bold py-6 rounded-2xl shadow-xl hover:bg-black transition-all text-sm uppercase tracking-widest">保存并锁定路段数据</button>
    </form>
  );
}
