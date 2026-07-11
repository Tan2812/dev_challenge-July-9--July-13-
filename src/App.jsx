import React, { useState, useEffect } from 'react';
import { Settings, Sparkles, Heart } from 'lucide-react';
import LandingPage from './components/LandingPage';
import Onboarding from './components/Onboarding';
import Dashboard from './components/Dashboard';
import SettingsModal from './components/SettingsModal';
import { generateRoadmap } from './utils/ai';

export default function App() {
  const [activeTab, setActiveTab] = useState('landing'); // 'landing' | 'onboarding' | 'dashboard'
  const [showSettings, setShowSettings] = useState(false);
  
  // Load configuration from local storage
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('passionpath_settings');
    return saved ? JSON.parse(saved) : { elevenLabsKey: '', voiceId: '21m00Tcm4TlvDq8ikWAM' };
  });

  // Load active passion from local storage
  const [passion, setPassion] = useState(() => {
    const saved = localStorage.getItem('passionpath_active_passion');
    return saved ? JSON.parse(saved) : null;
  });

  // Automatically transition to dashboard if passion already exists
  useEffect(() => {
    if (passion) {
      setActiveTab('dashboard');
    } else {
      setActiveTab('landing');
    }
  }, []);

  // Save settings on change
  const handleSaveSettings = (newSettings) => {
    setSettings(newSettings);
    localStorage.setItem('passionpath_settings', JSON.stringify(newSettings));
    
    // Propagate keys to current passion if active
    if (passion) {
      const updatedPassion = {
        ...passion,
        elevenLabsKey: newSettings.elevenLabsKey,
        voiceId: newSettings.voiceId
      };
      setPassion(updatedPassion);
      localStorage.setItem('passionpath_active_passion', JSON.stringify(updatedPassion));
    }
  };

  const handleUpdatePassion = (updatedPassion) => {
    setPassion(updatedPassion);
    localStorage.setItem('passionpath_active_passion', JSON.stringify(updatedPassion));
  };

  const handleGenerateJourney = async (onboardingData) => {
    // Inject API keys into passion payload for server connection
    const passionPayload = {
      ...onboardingData,
      elevenLabsKey: settings.elevenLabsKey,
      voiceId: settings.voiceId,
      checkIns: [],
      completedMilestones: [],
      streak: 1,
      reflection: ''
    };

    try {
      const roadmap = await generateRoadmap(passionPayload);
      const completePassion = {
        ...passionPayload,
        roadmap
      };

      setPassion(completePassion);
      localStorage.setItem('passionpath_active_passion', JSON.stringify(completePassion));
      setActiveTab('dashboard');
    } catch (error) {
      console.error("Roadmap generation failed:", error);
      alert("Failed to build roadmap. Check internet connection or Settings Key.");
    }
  };

  const handleResetJourney = () => {
    if (window.confirm("Are you sure you want to reset your journey? All accomplishments, streaks, and reflections will be cleared.")) {
      setPassion(null);
      localStorage.removeItem('passionpath_active_passion');
      setActiveTab('landing');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      
      {/* App Header */}
      <header className="app-header glass">
        <div className="logo-container" onClick={() => setActiveTab(passion ? 'dashboard' : 'landing')}>
          <div style={{
            background: 'linear-gradient(135deg, var(--color-rose) 0%, var(--color-pink) 100%)',
            padding: '6px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 10px var(--color-rose-glow)'
          }}>
            <Heart size={18} fill="#fff" stroke="#fff" />
          </div>
          <h1>
            <span className="gradient-text-indigo">Passion</span>Path
          </h1>
        </div>

        <div className="header-actions">
          <button 
            className="icon-btn" 
            onClick={() => setShowSettings(true)}
            data-tooltip="Settings & API Keys"
          >
            <Settings size={22} />
          </button>
        </div>
      </header>

      {/* Main Pages Content */}
      <main style={{ flexGrow: 1 }}>
        {activeTab === 'landing' && (
          <LandingPage 
            onStartJourney={() => setActiveTab('onboarding')}
            onOpenSettings={() => setShowSettings(true)}
          />
        )}

        {activeTab === 'onboarding' && (
          <Onboarding 
            onGenerate={handleGenerateJourney}
            onCancel={() => setActiveTab('landing')}
          />
        )}

        {activeTab === 'dashboard' && passion && (
          <Dashboard 
            passion={passion}
            onReset={handleResetJourney}
            onUpdatePassion={handleUpdatePassion}
          />
        )}
      </main>

      {/* Settings Modal overlay */}
      {showSettings && (
        <SettingsModal 
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}