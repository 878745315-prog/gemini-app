
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Plus, LayoutGrid, Database, Trophy, X, ArrowLeft, 
  Eye, Cloud, Share2, ShieldCheck, Download, Upload, Combine
} from 'lucide-react';
import { DistrictData, StreetData, ShopData, SiteData, EntityData } from './types.ts';
import SiteForm from './components/SiteForm.tsx';
import DistrictForm from './components/DistrictForm.tsx';
import StreetForm from './components/StreetForm.tsx';
import ShopForm from './components/ShopForm.tsx';
import EntityCard from './components/EntityCard.tsx';
import Dashboard from './components/Dashboard.tsx';
import RankingModule from './components/RankingModule.tsx';
import TrackingModule from './components/TrackingModule.tsx';
import BackupModule from './components/BackupModule.tsx';
import SiteDetailView from './components/SiteDetailView.tsx';
import DimensionDetailView from './components/DimensionDetailView.tsx';
import DimensionComparison from './components/DimensionComparison.tsx';
import { scoreDistrict, scoreStreet, scoreShop, scoreSite } from './services/scoringEngine.ts';

declare var Gun: any;

enum Tab { DASHBOARD = 'dashboard', ARCHIVE = 'archive', RANKING = 'ranking', TRACKING = 'tracking', BACKUP = 'backup' }
type SubTab = 'site' | 'district' | 'street' | 'shop';
enum View { LIST = 'list', ADD = 'add', EDIT = 'edit', DETAILS = 'details', COMPARE = 'compare' }

const gun = Gun({
  peers: ['https://gun-manhattan.herokuapp.com/gun', 'https://gunjs.herokuapp.com/gun'],
  localStorage: true
});
const appNode = gun.get('sitemaster_p2p_v4_stable');

const prepareForGun = (data: any) => {
  if (!data) return data;
  const clean = { ...data };
  Object.keys(clean).forEach(key => {
    if (Array.isArray(clean[key])) clean[key] = JSON.stringify(clean[key]);
    else if (typeof clean[key] === 'object' && clean[key] !== null && key !== '_') clean[key] = prepareForGun(clean[key]);
  });
  return clean;
};

const parseFromGun = (data: any) => {
  if (!data) return data;
  const { _, ...clean } = data;
  Object.keys(clean).forEach(key => {
    const val = clean[key];
    if (typeof val === 'string' && val.startsWith('[') && val.endsWith(']')) {
      try { clean[key] = JSON.parse(val); } catch (e) {}
    } else if (typeof val === 'object' && val !== null) {
      clean[key] = parseFromGun(val);
    }
  });
  return clean;
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.DASHBOARD);
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('site');
  const [view, setView] = useState<View>(View.LIST);
  
  const [sitesMap, setSitesMap] = useState<Record<string, SiteData>>({});
  const [districtsMap, setDistrictsMap] = useState<Record<string, DistrictData>>({});
  const [streetsMap, setStreetsMap] = useState<Record<string, StreetData>>({});
  const [shopsMap, setShopsMap] = useState<Record<string, ShopData>>({});

  const sites = useMemo(() => Object.values(sitesMap), [sitesMap]);
  const districts = useMemo(() => Object.values(districtsMap), [districtsMap]);
  const streets = useMemo(() => Object.values(streetsMap), [streetsMap]);
  const shops = useMemo(() => Object.values(shopsMap), [shopsMap]);

  const [activeEntity, setActiveEntity] = useState<any>(null);
  const [compareSelection, setCompareSelection] = useState<string[]>([]);

  useEffect(() => {
    const sync = (node: string, setter: any) => {
      appNode.get(node).map().on((data: any, id: string) => {
        setter((prev: any) => {
          if (!data) { const n = { ...prev }; delete n[id]; return n; }
          return { ...prev, [id]: parseFromGun(data) };
        });
      });
    };
    sync('sites', setSitesMap); sync('districts', setDistrictsMap);
    sync('streets', setStreetsMap); sync('shops', setShopsMap);
  }, []);

  const handleSave = (data: any) => {
    let res;
    if (data.type === 'site') res = scoreSite(data);
    else if (data.type === 'district') res = scoreDistrict(data);
    else if (data.type === 'street') res = scoreStreet(data);
    else res = scoreShop(data);
    
    const finalData = { ...data, ...res };
    const nodeMap = { site: 'sites', district: 'districts', street: 'streets', shop: 'shops' };
    appNode.get(nodeMap[data.type as SubTab]).get(data.id).put(prepareForGun(finalData));
    setView(View.LIST);
  };

  const handleImport = (backup: any, mode: 'merge' | 'replace') => {
    const collections = { sites: backup.sites, districts: backup.districts, streets: backup.streets, shops: backup.shops };
    Object.entries(collections).forEach(([node, items]) => {
      (items || []).forEach((item: any) => appNode.get(node).get(item.id).put(prepareForGun(item)));
    });
    alert("数据导入成功");
    setActiveTab(Tab.DASHBOARD);
  };

  const renderContent = () => {
    if (activeTab === Tab.DASHBOARD) return <Dashboard sites={sites} districts={districts} streets={streets} shops={shops} onNavigateTab={(t: any) => { setActiveTab(Tab.ARCHIVE); setActiveSubTab(t); }} onNavigateSite={(s) => { setActiveEntity(s); setView(View.DETAILS); setActiveSubTab('site'); setActiveTab(Tab.ARCHIVE); }} onNavigateBackup={() => setActiveTab(Tab.BACKUP)} />;
    if (activeTab === Tab.RANKING) return <RankingModule sites={sites} districts={districts} streets={streets} shops={shops} compareSelection={compareSelection} onToggleCompare={(e) => setCompareSelection(p => p.includes(e.id) ? p.filter(id => id !== e.id) : [...p, e.id])} onStartCompare={() => setView(View.COMPARE)} onUpdateSite={(s) => appNode.get('sites').get(s.id).put(prepareForGun(s))} onViewDetails={(s) => { setActiveEntity(s); setView(View.DETAILS); setActiveTab(Tab.ARCHIVE); }} />;
    if (activeTab === Tab.TRACKING) return <TrackingModule sites={sites} onUpdateSite={(s) => appNode.get('sites').get(s.id).put(prepareForGun(s))} onViewDetails={(s) => { setActiveEntity(s); setView(View.DETAILS); setActiveTab(Tab.ARCHIVE); }} />;
    if (activeTab === Tab.BACKUP) return <BackupModule sites={sites} districts={districts} streets={streets} shops={shops} logs={[]} onImport={handleImport} onAutoTest={() => {}} />;

    switch (view) {
      case View.LIST:
        return (
          <div className="space-y-12">
            <div className="flex justify-between items-end border-b-4 border-slate-100 pb-10">
              <h2 className="text-5xl font-black italic uppercase">实时共享库</h2>
              <button onClick={() => { setActiveEntity(null); setView(View.ADD); }} className="bg-black text-white px-8 py-4 rounded-2xl font-black italic flex items-center gap-2 hover:bg-slate-800 transition-all"><Plus /> 新增测量</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {(activeSubTab === 'site' ? sites : activeSubTab === 'district' ? districts : activeSubTab === 'street' ? streets : shops).map(item => (
                <EntityCard key={item.id} data={item} isSelectedForCompare={compareSelection.includes(item.id)} onDelete={() => appNode.get(`${activeSubTab}s`).get(item.id).put(null)} onEdit={() => { setActiveEntity(item); setView(View.EDIT); }} onEvaluate={() => {}} onSelectCompare={() => setCompareSelection(p => p.includes(item.id) ? p.filter(id => id !== item.id) : [...p, item.id])} onViewDetails={() => { setActiveEntity(item); setView(View.DETAILS); }} />
              ))}
            </div>
          </div>
        );
      case View.ADD:
      case View.EDIT:
        return (
          <div className="max-w-4xl mx-auto">
             <button onClick={() => setView(View.LIST)} className="mb-8 flex items-center gap-2 text-slate-400 font-bold uppercase text-xs"><X size={16} /> 取消</button>
             {activeSubTab === 'site' && <SiteForm site={activeEntity} districts={districts} streets={streets} shops={shops} onSubmit={handleSave} />}
             {activeSubTab === 'district' && <DistrictForm district={activeEntity} onSubmit={handleSave} />}
             {activeSubTab === 'street' && <StreetForm street={activeEntity} districts={districts} onSubmit={handleSave} />}
             {activeSubTab === 'shop' && <ShopForm shop={activeEntity} streets={streets} onSubmit={handleSave} />}
          </div>
        );
      case View.DETAILS:
        return <div className="max-w-5xl mx-auto"><button onClick={() => setView(View.LIST)} className="mb-8 flex items-center gap-2 text-slate-400 font-bold uppercase text-xs"><ArrowLeft size={16} /> 返回</button>{activeSubTab === 'site' ? <SiteDetailView site={activeEntity} onEvaluate={() => {}} /> : <DimensionDetailView entity={activeEntity} onEvaluate={() => {}} />}</div>;
      case View.COMPARE:
        return <div className="max-w-7xl mx-auto"><button onClick={() => setView(View.LIST)} className="mb-8 flex items-center gap-2 text-slate-400 font-bold uppercase text-xs"><X size={16} /> 关闭对比</button><DimensionComparison entities={[...sites, ...districts, ...streets, ...shops].filter(e => compareSelection.includes(e.id))} /></div>;
      default: return null;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <aside className="w-80 bg-white border-r-4 border-slate-100 flex flex-col p-10 gap-16">
        <h1 className="text-3xl font-black italic uppercase">SITE<span className="text-indigo-600">MASTER</span></h1>
        <nav className="flex flex-col gap-4">
          {[
            { id: Tab.DASHBOARD, label: '决策看板', icon: LayoutGrid },
            { id: Tab.ARCHIVE, label: '方案档案', icon: Database },
            { id: Tab.RANKING, label: '价值排行', icon: Trophy },
            { id: Tab.TRACKING, label: '长期跟踪', icon: Eye },
            { id: Tab.BACKUP, label: '数据管理', icon: Share2 },
          ].map(item => (
            <button key={item.id} onClick={() => { setActiveTab(item.id); setView(View.LIST); }} className={`flex items-center gap-4 px-6 py-4 rounded-[20px] transition-all ${activeTab === item.id ? 'bg-black text-white shadow-xl translate-x-2' : 'text-slate-400 hover:bg-slate-50'}`}>
              <item.icon size={20} /> <span className="font-black italic text-sm uppercase">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="mt-auto bg-indigo-50 p-6 rounded-2xl border border-indigo-100 text-indigo-700">
           <Cloud className="mb-2" size={24} />
           <p className="text-[10px] font-black uppercase tracking-widest">P2P Mesh Network</p>
           <p className="text-[8px] font-bold opacity-60">数据已实时同步至全网节点</p>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-12">{renderContent()}</main>
    </div>
  );
};

export default App;
