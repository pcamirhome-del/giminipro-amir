import React, { createContext, useContext, useState, useEffect } from 'react';
import { getConfig, saveConfig, AppConfig } from '../utils/configStore';

interface ConfigContextType {
  config: AppConfig;
  updateConfig: (newConfig: AppConfig) => void;
}

const ConfigContext = createContext<ConfigContextType | undefined>(undefined);

export const ConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<AppConfig>(getConfig());

  useEffect(() => {
    document.title = config.appName;
  }, [config.appName]);

  const updateConfig = (newConfig: AppConfig) => {
    saveConfig(newConfig);
    setConfig(newConfig);
    // If critical configs change, we might need reload, but we handle that in UI logic
  };

  return (
    <ConfigContext.Provider value={{ config, updateConfig }}>
      {children}
    </ConfigContext.Provider>
  );
};

export const useConfig = () => {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useConfig must be used within a ConfigProvider');
  }
  return context;
};