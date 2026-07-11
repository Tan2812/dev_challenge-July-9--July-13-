import React, { useState } from 'react';
import { X, Key, Info, HelpCircle } from 'lucide-react';

const PRESET_VOICES = [
  { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel (Warm / Narrator)' },
  { id: 'AZnzlk1XvdvUeBnXmlld', name: 'Dom (Energetic / Professional)' },
  { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella (Soft / Narrative)' },
  { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni (Deep / Inspiring)' },
  { id: 'custom', name: 'Custom Voice ID...' }
];

export default function SettingsModal({ settings, onSave, onClose }) {
  const [elevenLabsKey, setElevenLabsKey] = useState(settings.elevenLabsKey || '');
  const [voiceId, setVoiceId] = useState(settings.voiceId || '21m00Tcm4TlvDq8ikWAM');
  const [customVoiceId, setCustomVoiceId] = useState(
    PRESET_VOICES.some(v => v.id === settings.voiceId) ? '' : settings.voiceId || ''
  );
  const [showHelp, setShowHelp] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalVoiceId = voiceId === 'custom' ? customVoiceId : voiceId;
    onSave({
      elevenLabsKey: elevenLabsKey.trim(),
      voiceId: finalVoiceId.trim()
    });
    onClose();
  };

  return (
    <div className="modal-backdrop">
      <div className="settings-card glass">
        <div className="settings-header">
          <div className="title-with-icon">
            <Key className="accent-indigo" size={24} />
            <h2>Settings & Keys</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="settings-form">
          <div className="form-info-banner">
            <Info size={16} className="accent-cyan" />
            <p>
              AI roadmaps and reflections are generated automatically — no key needed. Add an ElevenLabs key below for cinematic voice narration, or leave it blank to use your browser's built-in voice instead.
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="elevenlabs-key">ElevenLabs API Key</label>
            <input
              id="elevenlabs-key"
              type="password"
              placeholder="ElevenLabs API Key..."
              value={elevenLabsKey}
              onChange={(e) => setElevenLabsKey(e.target.value)}
              className="glass-input"
            />
            <p className="field-hint">
              Used to synthesize the cinematic voice narration of your growth story.
            </p>
          </div>

          {elevenLabsKey && (
            <div className="form-group">
              <label htmlFor="voice-select">ElevenLabs Voice</label>
              <select
                id="voice-select"
                value={PRESET_VOICES.some(v => v.id === voiceId) ? voiceId : 'custom'}
                onChange={(e) => {
                  setVoiceId(e.target.value);
                  if (e.target.value !== 'custom') setCustomVoiceId('');
                }}
                className="glass-select"
              >
                {PRESET_VOICES.map(voice => (
                  <option key={voice.id} value={voice.id}>
                    {voice.name}
                  </option>
                ))}
              </select>

              {(voiceId === 'custom' || !PRESET_VOICES.some(v => v.id === voiceId)) && (
                <input
                  type="text"
                  placeholder="Enter Voice ID..."
                  value={customVoiceId}
                  onChange={(e) => setCustomVoiceId(e.target.value)}
                  className="glass-input custom-voice-input"
                  required
                />
              )}
            </div>
          )}

          <div className="help-toggle-container">
            <button
              type="button"
              className="text-btn flex-center"
              onClick={() => setShowHelp(!showHelp)}
            >
              <HelpCircle size={14} style={{ marginRight: '6px' }} />
              {showHelp ? 'Hide API help' : 'Where do I get keys?'}
            </button>

            {showHelp && (
              <div className="api-help-content">
                <p>
                  <strong>ElevenLabs API Key:</strong> Register at{' '}
                  <a href="https://elevenlabs.io/" target="_blank" rel="noreferrer">
                    ElevenLabs
                  </a> and find your key in the Profile Settings panel.
                </p>
              </div>
            )}
          </div>

          <div className="settings-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}