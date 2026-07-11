import React, { useState, useEffect, useRef } from 'react';
import { Play, Square, Volume2, Sparkles, Loader2 } from 'lucide-react';
import { generateVoiceStory } from '../utils/ai';

export default function VoiceStoryPlayer({ passion, completedCount, totalCount, streak, recentReflection }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [spokenText, setSpokenText] = useState('');
  const [mode, setMode] = useState('none'); // 'none' | 'elevenlabs' | 'webspeech'

  const audioRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);
  const utteranceRef = useRef(null);

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const handlePlayPause = async () => {
    if (isPlaying) {
      // Stop playback
      if (mode === 'elevenlabs' && audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } else if (mode === 'webspeech' && synthRef.current) {
        synthRef.current.cancel();
      }
      setIsPlaying(false);
      return;
    }

    setIsLoading(true);

    try {
      // Check if we need to fetch from ElevenLabs or Web Speech API
      const key = passion.elevenLabsKey || '';
      
      const { text, audioUrl: synthUrl } = await generateVoiceStory(
        passion,
        completedCount,
        totalCount,
        streak,
        recentReflection,
        key,
        passion.voiceId
      );

      setSpokenText(text);

      if (synthUrl) {
        // ElevenLabs returned sound
        setAudioUrl(synthUrl);
        setMode('elevenlabs');
        
        if (audioRef.current) {
          audioRef.current.pause();
        }
        
        const audio = new Audio(synthUrl);
        audioRef.current = audio;
        audio.play();
        setIsPlaying(true);
        audio.onended = () => {
          setIsPlaying(false);
        };
      } else {
        // Web Speech API fallback
        setMode('webspeech');
        if (synthRef.current) {
          synthRef.current.cancel();
          
          const utterance = new SpeechSynthesisUtterance(text);
          utteranceRef.current = utterance;
          
          // Select a high quality English voice if possible
          const voices = synthRef.current.getVoices();
          const selectedVoice = voices.find(v => v.lang.includes('en-US') && v.name.includes('Natural')) || 
                                voices.find(v => v.lang.startsWith('en')) || 
                                voices[0];
                                
          if (selectedVoice) {
            utterance.voice = selectedVoice;
          }
          
          utterance.rate = 0.95;
          utterance.pitch = 1.05;
          
          utterance.onend = () => {
            setIsPlaying(false);
          };
          
          utterance.onerror = () => {
            setIsPlaying(false);
          };

          synthRef.current.speak(utterance);
          setIsPlaying(true);
        } else {
          alert("Speech synthesis is not supported in this browser.");
        }
      }
    } catch (err) {
      console.error(err);
      alert("Failed to synthesize your journey story. Please check settings or try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="voice-panel glass glass-card-glow-indigo">
      <div className="dashboard-panel-header">
        <h3>
          <Volume2 size={18} className="accent-indigo" />
          Voice Story Narrative
        </h3>
        {passion.elevenLabsKey ? (
          <span className="category-tag" style={{ background: 'rgba(99, 102, 241, 0.15)', borderColor: 'rgba(99, 102, 241, 0.3)', color: '#a5b4fc', fontSize: '11px' }}>
            ElevenLabs Active
          </span>
        ) : (
          <span className="category-tag" style={{ background: 'rgba(6, 182, 212, 0.15)', borderColor: 'rgba(6, 182, 212, 0.3)', color: '#cffafe', fontSize: '11px' }}>
            Browser Voice Mode
          </span>
        )}
      </div>

      <p className="voice-intro">
        Listen to a cinematic audio synthesis of your journey, summarizing your passion, completed milestones, streaks, and reflections.
      </p>

      <div className="voice-controls">
        <button
          className="btn-primary"
          onClick={handlePlayPause}
          disabled={isLoading}
          style={{
            padding: '10px 18px',
            borderRadius: 'var(--radius-full)',
            background: isPlaying ? 'linear-gradient(135deg, var(--color-rose) 0%, var(--color-pink) 100%)' : undefined,
            boxShadow: isPlaying ? '0 4px 15px rgba(244, 63, 94, 0.3)' : undefined
          }}
        >
          {isLoading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : isPlaying ? (
            <>
              <Square size={16} style={{ marginRight: '6px' }} />
              Stop Recap
            </>
          ) : (
            <>
              <Play size={16} style={{ marginRight: '6px' }} />
              Hear My Journey
            </>
          )}
        </button>

        {/* Animated Audio Waveform Visualizer */}
        <div className="waveform-container">
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className={`waveform-bar ${isPlaying ? 'playing' : ''}`}
              style={{
                background: isPlaying 
                  ? 'linear-gradient(to top, var(--color-indigo), var(--color-pink))' 
                  : 'var(--text-muted)'
              }}
            ></div>
          ))}
        </div>
      </div>

      {isPlaying && spokenText && (
        <div 
          className="animate-fade-in" 
          style={{ 
            marginTop: '16px', 
            fontSize: '12px', 
            color: 'var(--text-secondary)', 
            fontStyle: 'italic', 
            padding: '12px', 
            background: 'rgba(255, 255, 255, 0.02)', 
            border: '1px solid var(--border-light)', 
            borderRadius: 'var(--radius-sm)',
            lineHeight: '1.5'
          }}
        >
          <Sparkles size={12} className="accent-indigo" style={{ display: 'inline', marginRight: '6px' }} />
          "{spokenText}"
        </div>
      )}
    </div>
  );
}
