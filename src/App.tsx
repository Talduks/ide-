import React, { useState, useRef, useEffect } from 'react';
import {
  FolderOpen,
  Code2,
  Bot,
  TerminalSquare,
  Settings,
  Play,
  MoreVertical,
  ChevronRight,
  ChevronDown,
  FileJson,
  FileCode2,
  FileText,
  Send,
  Sparkles,
  Command,
  Search,
  Plus,
  X,
  Check
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- MOCK DATA ---


type FileItem = {
  name: string;
  type: 'file' | 'folder';
  content?: string;
  children?: FileItem[];
  isOpen?: boolean;
};

const initialFiles: FileItem[] = [
  {
    name: 'src',
    type: 'folder',
    isOpen: true,
    children: [
      {
        name: 'App.tsx',
        type: 'file',
        content: `import React from 'react';\n\nexport default function App() {\n  return (\n    <div className="app">\n      <h1>Hello Mobile IDE</h1>\n    </div>\n  );\n}\n`,
      },
      {
        name: 'main.tsx',
        type: 'file',
        content: `import { createRoot } from 'react-dom/client';\nimport App from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n`,
      },
      {
        name: 'utils.ts',
        type: 'file',
        content: `export const formatData = (data: any) => {\n  return JSON.stringify(data, null, 2);\n};\n`,
      }
    ]
  },
  {
    name: 'public',
    type: 'folder',
    isOpen: false,
    children: [
      { name: 'vite.svg', type: 'file', content: '<!-- svg code -->' }
    ]
  },
  { name: 'index.html', type: 'file', content: `<!DOCTYPE html>\n<html lang="en">\n  <body>\n    <div id="root"></div>\n  </body>\n</html>\n` },
  { name: 'package.json', type: 'file', content: `{\n  "name": "mobile-ide",\n  "version": "1.0.0"\n}\n` },
];

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

export type AIProvider = 'openai' | 'anthropic' | 'gemini' | 'groq' | 'local';

export type AIConfig = {
  activeProvider: AIProvider;
  keys: {
    openai: string;
    anthropic: string;
    gemini: string;
    groq: string;
    local: string; // Used for endpoint URL
  };
};

// --- COMPONENTS ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'files' | 'editor' | 'chat' | 'terminal'>('editor');
  const [files, setFiles] = useState<FileItem[]>(initialFiles);
  const [activeFilePath, setActiveFilePath] = useState<string>('src/App.tsx');
  
  // Flatten files to easily find the active content
  const getFileContent = (path: string): string => {
    const parts = path.split('/');
    let currentList = files;
    let content = '';
    
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const found = currentList.find(f => f.name === part);
        if (found) {
            if (found.type === 'file') {
                content = found.content || '';
            } else if (found.children) {
                currentList = found.children;
            }
        }
    }
    return content;
  };

  const [activeContent, setActiveContent] = useState<string>(getFileContent('src/App.tsx'));
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState<AIConfig>({
    activeProvider: 'gemini',
    keys: {
      openai: '',
      anthropic: '',
      gemini: '',
      groq: '',
      local: 'http://localhost:11434/api/generate',
    }
  });

  // Sync content when file changes
  useEffect(() => {
    setActiveContent(getFileContent(activeFilePath));
  }, [activeFilePath]);

  const handleUpdateContent = (newContent: string) => {
    setActiveContent(newContent);
    // In a real app we would update the `files` state deeply here
  };

  return (
    <div className="flex flex-col h-dvh w-dvw bg-[#1e1e1e] text-[#cccccc] font-sans overflow-hidden selection:bg-[#264f78]">
      {/* Top Header */}
      <header className="h-12 bg-[#252526] border-b border-[#333333] flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center gap-2">
            <Command className="w-5 h-5 text-[#007acc]" />
            <span className="font-semibold text-sm tracking-tight text-[#cccccc]">vstudio<span className="text-[#007acc]">mobile</span></span>
        </div>
        {activeTab === 'editor' && (
          <div className="flex items-center text-xs text-[#999999] bg-[#1e1e1e] px-3 py-1 rounded-full border border-[#333333] max-w-[150px] truncate">
            {activeFilePath}
          </div>
        )}
        <div className="flex items-center gap-3">
          <button className="text-[#cccccc] hover:text-white transition-colors">
            <Play className="w-4 h-4 fill-current text-[#89d185]" />
          </button>
          <button 
            className="text-[#cccccc] hover:text-white transition-colors"
            onClick={() => setIsSettingsOpen(true)}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden relative flex flex-col bg-[#1e1e1e]">
        {activeTab === 'files' && (
            <FileExplorer 
              files={files} 
              activeFilePath={activeFilePath}
              onSelectFile={(path) => {
                setActiveFilePath(path);
                setActiveTab('editor');
              }}
              onToggleFolder={(path) => {
                // deep copy and toggle logic would go here
              }}
            />
        )}
        {activeTab === 'editor' && (
            <CodeEditor 
                content={activeContent} 
                onChange={handleUpdateContent}
                fileName={activeFilePath.split('/').pop() || ''}
            />
        )}
        {activeTab === 'chat' && (
            <AIChat 
                activeFilePath={activeFilePath} 
                fileContent={activeContent}
                aiConfig={aiConfig}
            />
        )}
        {activeTab === 'terminal' && (
            <Terminal />
        )}

        {isSettingsOpen && (
            <SettingsModal 
                config={aiConfig} 
                onSave={(newConfig) => {
                    setAiConfig(newConfig);
                    setIsSettingsOpen(false);
                }} 
                onClose={() => setIsSettingsOpen(false)} 
            />
        )}
      </main>

      {/* Bottom Navigation (Activity Bar equivalent) */}
      <nav className="h-20 bg-[#1e1e1e] border-t border-[#333333] shrink-0 flex items-center justify-around px-6 pb-4">
        <NavItem 
            icon={<FolderOpen className="w-5 h-5" />} 
            label="Arquivos" 
            isActive={activeTab === 'files'} 
            onClick={() => setActiveTab('files')} 
        />
        <NavItem 
            icon={<Code2 className="w-5 h-5" />} 
            label="Editor" 
            isActive={activeTab === 'editor'} 
            onClick={() => setActiveTab('editor')} 
        />
        <NavItem 
            icon={
                <div className="relative">
                    <div className="w-6 h-6 rounded-lg border-2 border-current flex items-center justify-center text-[10px] font-bold">IA</div>
                    {activeTab === 'chat' && <Sparkles className="w-3 h-3 absolute -top-1 -right-1 text-yellow-400" />}
                </div>
            } 
            label="Agente" 
            isActive={activeTab === 'chat'} 
            onClick={() => setActiveTab('chat')} 
            highlight
        />
        <NavItem 
            icon={<TerminalSquare className="w-5 h-5" />} 
            label="Terminal" 
            isActive={activeTab === 'terminal'} 
            onClick={() => setActiveTab('terminal')} 
        />
      </nav>
    </div>
  );
}

// --- SUB-COMPONENTS ---

function NavItem({ icon, label, isActive, onClick, highlight }: { icon: React.ReactNode, label: string, isActive: boolean, onClick: () => void, highlight?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center space-y-1 transition-all relative pt-2",
        isActive ? (highlight ? "text-[#007acc] opacity-100" : "text-[#007acc] opacity-100") : "text-gray-300 opacity-40 hover:opacity-100"
      )}
    >
      <div className={cn("w-1 h-1 rounded-full bg-[#007acc] mb-1 transition-opacity", isActive ? "opacity-100" : "opacity-0")}></div>
      {icon}
    </button>
  );
}

function FileExplorer({ 
    files, 
    activeFilePath,
    onSelectFile,
    onToggleFolder 
}: { 
    files: FileItem[], 
    activeFilePath: string,
    onSelectFile: (path: string) => void,
    onToggleFolder: (path: string) => void
}) {
  const renderTree = (items: FileItem[], prefix: string = '') => {
    return items.map((item) => {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      const isFolder = item.type === 'folder';
      const isActive = activeFilePath === path;

      return (
        <div key={path} className="flex flex-col">
          <button
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-sm transition-colors text-left",
              isActive ? "bg-[#37373d] text-white" : "hover:bg-[#2a2d2e] text-[#cccccc]"
            )}
            onClick={() => isFolder ? onToggleFolder(path) : onSelectFile(path)}
          >
            <div className="w-4 flex justify-center shrink-0">
                {isFolder ? (
                item.isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                ) : null}
            </div>
            {getFileIcon(item.name, isFolder, item.isOpen)}
            <span className="truncate">{item.name}</span>
          </button>
          
          {isFolder && item.isOpen && item.children && (
            <div className="pl-4 border-l border-[#333333] ml-5">
              {renderTree(item.children, path)}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2 text-xs font-semibold tracking-wider text-[#cccccc] uppercase flex items-center justify-between">
        <span>Explorador</span>
        <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#cccccc] cursor-pointer hover:text-white" />
            <Search className="w-4 h-4 text-[#cccccc] cursor-pointer hover:text-white" />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-2 pb-20">
        {renderTree(files)}
      </div>
    </div>
  );
}

function getFileIcon(name: string, isFolder: boolean, isOpen?: boolean) {
  if (isFolder) {
    return isOpen ? <FolderOpen className="w-4 h-4 text-[#dcb67a]" /> : <FolderOpen className="w-4 h-4 text-[#dcb67a]" />; // Could use standard folder
  }
  if (name.endsWith('.tsx') || name.endsWith('.ts')) return <FileCode2 className="w-4 h-4 text-[#519aba]" />;
  if (name.endsWith('.json')) return <FileJson className="w-4 h-4 text-[#cbcb41]" />;
  return <FileText className="w-4 h-4 text-[#cccccc]" />;
}


function CodeEditor({ content, onChange, fileName }: { content: string, onChange: (c: string) => void, fileName: string }) {
  // A simplistic line numbers implementation
  const lineCount = content.split('\n').length;
  const lines = Array.from({ length: Math.max(lineCount, 1) }, (_, i) => i + 1);

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e]">
      {/* Editor Tabs */}
      <div className="bg-[#252526] flex items-center justify-between h-12 border-b border-[#333333] shrink-0">
        <div className="flex-1 flex px-4 gap-4 overflow-x-hidden h-full">
          <div className="flex items-center gap-2 border-b-2 border-[#007acc] h-full text-[#75beff] text-xs">
              {getFileIcon(fileName, false)}
              <span>{fileName}</span>
              <button className="w-4 h-4 ml-1 rounded hover:bg-[#333] flex items-center justify-center text-[10px]">&times;</button>
          </div>
          {/* Mock secondary inactive tab */}
          <div className="flex items-center gap-2 opacity-50 h-full text-xs text-[#cccccc]">
              <span>auth.ts</span>
              <button className="w-4 h-4 ml-1 rounded hover:bg-[#333] flex items-center justify-center text-[10px]">&times;</button>
          </div>
        </div>
        <div className="px-4 flex gap-3 pb-1">
            <MoreVertical className="w-4 h-4 opacity-70 text-[#cccccc]" />
            <div className="w-2 h-2 rounded-full bg-green-500 mt-1 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Line Numbers */}
        <div className="w-8 shrink-0 bg-[#1e1e1e] flex flex-col items-end py-4 pr-3 text-[13px] text-gray-600 font-mono select-none overflow-hidden">
          {lines.map(n => <div key={n} className="leading-relaxed">{n}</div>)}
        </div>
        
        {/* Actual Editor (TextArea) */}
        <textarea
          value={content}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 bg-transparent text-[#d4d4d4] font-mono text-[13px] p-4 pt-4 leading-relaxed resize-none focus:outline-none focus:ring-0 whitespace-pre overflow-auto"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
        />

        {/* Floating AI Suggestion Card Mockup */}
        <div className="absolute bottom-4 left-4 right-4 bg-[#2d2d30] border border-[#007acc] rounded-xl p-4 shadow-2xl transform">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
               <span className="text-[10px] text-white">✨</span>
            </div>
            <span className="text-[11px] font-bold text-white tracking-wide uppercase">Sugestão do Agente</span>
          </div>
          <p className="text-[12px] text-gray-300 leading-tight mb-3">
            Notei um possível vazamento de memória no seu useEffect atual. Gostaria que eu refatorasse usando um controlador de limpeza?
          </p>
          <div className="flex gap-2">
            <button className="flex-1 bg-[#007acc] text-white py-1.5 rounded-md text-[11px] font-medium">Aplicar Correção</button>
            <button className="flex-1 bg-transparent border border-gray-600 text-gray-300 py-1.5 rounded-md text-[11px] font-medium">Ignorar</button>
          </div>
        </div>
      </div>
    </div>
  );
}


function AIChat({ activeFilePath, fileContent, aiConfig }: { activeFilePath: string, fileContent: string, aiConfig: AIConfig }) {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'assistant', content: 'Olá! Sou seu agente de desenvolvimento de IA. Como posso ajudar com seu aplicativo hoje?' }
  ]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const providerNames = {
    openai: 'OpenAI (GPT-4o)',
    anthropic: 'Claude 3.5 Sonnet',
    gemini: 'Gemini 1.5 Pro',
    groq: 'Groq (Llama 3)',
    local: 'Local (Ollama)',
  };

  const handleSend = () => {
    if (!input.trim()) return;
    
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    
    // Mock Agent Response
    setTimeout(() => {
        const reply: Message = {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: `Vejo que você está trabalhando no arquivo **${activeFilePath}**. Posso ajudá-lo a refatorar ou adicionar novos recursos. Me diga o que precisa!`
        };
        setMessages(prev => [...prev, reply]);
    }, 1000);
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col h-full bg-[#1e1e1e]">
       <div className="px-4 py-3 bg-[#252526] border-b border-[#333333] flex items-center justify-between shrink-0">
         <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#007acc]" />
            <span className="font-medium text-[#cccccc]">Agente IA</span>
         </div>
         <span className="text-[10px] bg-[#333] border border-[#444] px-2 py-0.5 rounded text-[#999]">
             {providerNames[aiConfig.activeProvider]}
         </span>
       </div>

       <div className="flex-1 overflow-y-auto p-4 space-y-4">
         {messages.map(msg => (
             <div key={msg.id} className={cn(
                 "flex w-full",
                 msg.role === 'user' ? "justify-end" : "justify-start"
             )}>
                 <div className={cn(
                     "max-w-[85%] rounded-lg px-3 py-2 text-sm leading-relaxed",
                     msg.role === 'user' 
                        ? "bg-[#007acc] text-white" 
                        : "bg-[#2d2d2d] text-[#e0e0e0] border border-[#3c3c3c]"
                 )}>
                     {msg.role === 'assistant' && (
                         <div className="flex items-center gap-1.5 mb-1.5">
                             <Sparkles className="w-3 h-3 text-yellow-400" />
                             <span className="text-xs font-semibold text-[#999]">Agente</span>
                         </div>
                     )}
                     <div className="whitespace-pre-wrap">{msg.content}</div>
                 </div>
             </div>
         ))}
         <div ref={chatEndRef} />
       </div>

       {/* Chat Input */}
       <div className="p-4 bg-[#252526] border-t border-[#333333] shrink-0 pb-safe">
         <div className="flex items-center bg-[#3c3c3c] rounded-full px-4 py-2 gap-3 transition-colors">
            <span className="text-purple-400">✦</span>
            <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Peça ao agente para construir algo..."
                className="bg-transparent flex-1 text-xs outline-none text-gray-200"
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSend();
                    }
                }}
            />
            <button 
                onClick={handleSend}
                disabled={!input.trim()}
                className="bg-[#007acc] w-7 h-7 rounded-full flex items-center justify-center shadow-lg disabled:opacity-50 transition-opacity"
                title="Enviar Mensagem"
            >
                <Send className="w-3.5 h-3.5 text-white" />
            </button>
         </div>
       </div>
    </div>
  );
}


function Terminal() {
    return (
        <div className="flex flex-col h-full bg-[#1e1e1e]">
            <div className="flex space-x-4 px-4 py-2 bg-[#252526] border-b border-[#333333] text-xs font-medium text-[#cccccc] shrink-0 uppercase tracking-wider">
                <span className="text-[#007acc] border-b-2 border-[#007acc] pb-1 cursor-pointer">Terminal</span>
                <span className="hover:text-white cursor-pointer pb-1">Saída</span>
                <span className="hover:text-white cursor-pointer pb-1">Console de Depuração</span>
            </div>
            <div className="flex-1 p-4 font-mono text-sm overflow-auto text-[#cccccc]">
                 <div className="text-[#89d185]">mobile-ide@dev ~/projeto $</div>
                 <div className="mt-1">npm run dev</div>
                 <div className="mt-2 text-[#007acc]">&gt; mobile-ide@1.0.0 dev</div>
                 <div className="text-[#007acc]">&gt; vite</div>
                 <div className="mt-2 text-[#89d185]">
                     VITE v6.2.0  pronto em 352 ms
                 </div>
                 <div className="mt-2">
                     <span className="text-[#89d185]">➜</span>  <span className="font-bold">Local:</span>   http://localhost:3000/
                 </div>
                 <div className="mt-1">
                     <span className="text-[#89d185]">➜</span>  <span className="font-bold">Network:</span> use --host to expose
                 </div>
                 <div className="mt-4 text-[#89d185]">mobile-ide@dev ~/projeto $ <span className="animate-pulse">_</span></div>
            </div>
        </div>
    );
}

function SettingsModal({ config, onSave, onClose }: { config: AIConfig, onSave: (c: AIConfig) => void, onClose: () => void }) {
  const [localConfig, setLocalConfig] = useState<AIConfig>(config);

  const providers = [
    { id: 'gemini', name: 'Google Gemini', desc: 'Poderosos modelos multimodais' },
    { id: 'anthropic', name: 'Anthropic Claude', desc: 'Excelente para tarefas de código' },
    { id: 'openai', name: 'OpenAI', desc: 'GPT-4 e outros modelos' },
    { id: 'groq', name: 'Groq', desc: 'Inferência LPU ultra-rápida' },
    { id: 'local', name: 'IA Local', desc: 'Ollama, Llama.cpp, etc.' },
  ] as const;

  return (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-[#1e1e1e] border border-[#333333] w-full max-w-md rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-4 border-b border-[#333333] shrink-0">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#cccccc]" />
            <h2 className="text-[#cccccc] font-semibold">Configuração da IA</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-md text-[#858585] hover:text-white hover:bg-[#333333] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-6">
          {/* Provider Selection */}
          <div className="space-y-3">
            <label className="text-xs font-semibold tracking-wider text-[#999999] uppercase">Provedor Ativo</label>
            <div className="grid gap-2">
              {providers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setLocalConfig({ ...localConfig, activeProvider: p.id })}
                  className={cn(
                    "flex items-center p-3 rounded-xl border text-left transition-all",
                    localConfig.activeProvider === p.id 
                      ? "bg-[#007acc]/10 border-[#007acc]" 
                      : "bg-[#252526] border-[#333333] hover:border-[#555555]"
                  )}
                >
                  <div className="flex-1">
                    <div className="text-sm font-medium text-white">{p.name}</div>
                    <div className="text-[11px] text-[#858585] mt-0.5">{p.desc}</div>
                  </div>
                  {localConfig.activeProvider === p.id && (
                    <div className="w-5 h-5 rounded-full bg-[#007acc] flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* API Key / Endpoint Input */}
          <div className="space-y-3 bg-[#252526] p-4 rounded-xl border border-[#333333]">
            <label className="text-xs font-semibold tracking-wider text-[#999999] uppercase">
              {localConfig.activeProvider === 'local' ? 'URL do Endpoint' : 'Chave da API'}
            </label>
            
            <input
              type={localConfig.activeProvider === 'local' ? 'text' : 'password'}
              value={localConfig.keys[localConfig.activeProvider] || ''}
              onChange={(e) => setLocalConfig({
                ...localConfig,
                keys: { ...localConfig.keys, [localConfig.activeProvider]: e.target.value }
              })}
              placeholder={localConfig.activeProvider === 'local' ? 'ex. http://localhost:11434/api/generate' : 'Insira sua chave de API...'}
              className="w-full bg-[#1e1e1e] border border-[#3c3c3c] text-sm text-[#cccccc] rounded-lg px-3 py-2.5 focus:outline-none focus:border-[#007acc] transition-colors"
            />
            {localConfig.activeProvider !== 'local' && (
              <p className="text-[11px] text-[#858585]">
                Sua chave é armazenada localmente em seu navegador e nunca é enviada para servidores externos.
              </p>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-[#333333] bg-[#252526] rounded-b-2xl shrink-0 flex gap-3">
            <button 
                onClick={onClose}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium text-[#cccccc] bg-[#333333] hover:bg-[#444444] transition-colors"
            >
                Cancelar
            </button>
            <button 
                onClick={() => onSave(localConfig)}
                className="flex-1 py-2.5 rounded-lg text-sm font-medium text-white bg-[#007acc] hover:bg-[#005f9e] transition-colors"
            >
                Salvar Alterações
            </button>
        </div>
      </div>
    </div>
  );
}
