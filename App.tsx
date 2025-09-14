import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { ResultCard } from './components/ResultCard';
import { MapComparison } from './components/MapComparison';
import { Spinner } from './components/Spinner';
import { analyzeDamage, generateBeforeImage, startChat } from './services/geminiService';
import type { AnalysisResult } from './types';
import { InfoIcon, DownloadIcon, MicrophoneIcon, LocationMarkerIcon, CheckCircleIcon } from './components/icons';
import { downloadText, downloadImage } from './utils/downloadUtils';
import { Chatbot } from './components/Chatbot';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';

type Location = { lat: number; lng: number };

const App: React.FC = () => {
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [description, setDescription] = useState<string>('');
  const [location, setLocation] = useState<Location | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [beforeImageUrl, setBeforeImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [progressMessage, setProgressMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const descriptionBeforeRecording = useRef('');

  const { isListening, transcript, startListening, stopListening, hasRecognitionSupport } = useSpeechRecognition();

  const handleMicClick = () => {
    if (isListening) {
      stopListening();
    } else {
      descriptionBeforeRecording.current = description;
      startListening();
    }
  };
  
  // Effect to commit the final transcript when listening stops
  useEffect(() => {
      if (!isListening && transcript) {
        setDescription(prev => (descriptionBeforeRecording.current ? descriptionBeforeRecording.current + ' ' : '') + transcript);
      }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening]);


  const handleFilesUpdate = (files: File[]) => {
    setImageFiles(files);
    if (analysisResult) {
        setAnalysisResult(null);
        setBeforeImageUrl(null);
    }
    setError(null);
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setError(null); // Clear previous location errors
      },
      () => {
        setError("Unable to retrieve your location. Please ensure location services are enabled in your browser settings and try again.");
      }
    );
  };

  const handleAnalyzeClick = useCallback(async () => {
    if (imageFiles.length === 0) {
      setError('Please upload at least one image of the damage.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnalysisResult(null);
    setBeforeImageUrl(null);

    try {
      setProgressMessage('Analyzing damage from image(s), description, and location...');
      const result = await analyzeDamage(imageFiles, description, location);
      setAnalysisResult(result);
      startChat(result); // Initialize the chat session with context

      setProgressMessage('Generating pre-disaster visualization...');
      const generatedImage = await generateBeforeImage(result.beforeImagePrompt);
      setBeforeImageUrl(generatedImage);

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred during analysis.');
    } finally {
      setIsLoading(false);
      setProgressMessage('');
    }
  }, [imageFiles, description, location]);

  const resetState = () => {
    setImageFiles([]);
    setDescription('');
    setAnalysisResult(null);
    setBeforeImageUrl(null);
    setLocation(null);
    setError(null);
    setIsLoading(false);
  };
  
  const handleDownloadReport = () => {
    if (!analysisResult) return;

    const locationInfo = location ? `\nLocation:
- Latitude: ${location.lat}
- Longitude: ${location.lng}\n` : '';
    
    const reportContent = `
Disaster Response Analysis Report
=================================
${locationInfo}
Severity: ${analysisResult.severity}

Damage Assessment:
------------------
${analysisResult.damageAssessment}

Immediate Safety Guidance:
--------------------------
- ${analysisResult.actionableGuidance.join('\n- ')}
    `.trim();

    downloadText(reportContent, 'disaster-analysis-report.txt');
  };

  const handleDownloadImage = () => {
      if (!beforeImageUrl) return;
      downloadImage(beforeImageUrl, 'before-disaster-image.jpeg');
  };

  const displayDescription = isListening
    ? (descriptionBeforeRecording.current ? descriptionBeforeRecording.current + ' ' : '') + transcript
    : description;

  return (
    <div className="min-h-screen bg-slate-900 text-gray-200 font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        {!analysisResult && !isLoading && (
          <div className="max-w-3xl mx-auto bg-slate-800/50 rounded-2xl shadow-2xl p-6 md:p-8 border border-slate-700">
            <h2 className="text-2xl font-bold text-cyan-400 mb-4">Report Damage</h2>
            <p className="text-slate-400 mb-6">Upload photos of the affected area and provide a brief description to receive an AI-powered damage assessment and safety guidance.</p>
            
            <div className="space-y-6">
              <FileUpload onFilesUpdate={handleFilesUpdate} />

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-slate-300 mb-2">
                  Voice Description / Context
                </label>
                <div className="relative">
                  <textarea
                    id="description"
                    rows={4}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 pr-12 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition duration-200 placeholder-slate-500"
                    placeholder="e.g., 'I see large cracks in the foundation...' or click the mic to speak."
                    value={displayDescription}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={isListening}
                  />
                  {hasRecognitionSupport && (
                    <button
                      onClick={handleMicClick}
                      className={`absolute top-1/2 right-3 -translate-y-1/2 p-2 rounded-full transition-colors ${isListening ? 'bg-cyan-500/20 text-cyan-400 animate-pulse' : 'text-slate-400 hover:bg-slate-700'}`}
                      aria-label={isListening ? 'Stop recording' : 'Start recording'}
                    >
                        <MicrophoneIcon className="w-6 h-6" />
                    </button>
                  )}
                </div>
                 {isListening && <p className="text-xs text-cyan-400 mt-1">Listening... Click the mic to stop.</p>}
              </div>
              
              <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Add Location (Recommended)
                  </label>
                  {!location ? (
                    <button
                      onClick={handleGetLocation}
                      className="w-full flex items-center justify-center gap-2 bg-slate-700 text-slate-200 font-bold py-3 px-4 rounded-lg hover:bg-slate-600 transition-colors duration-300"
                    >
                      <LocationMarkerIcon />
                      Add Current Location
                    </button>
                  ) : (
                    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 text-green-400 font-semibold">
                            <CheckCircleIcon className="w-5 h-5"/>
                            Location Added
                          </div>
                          <p className="text-xs text-slate-400 mt-1">
                            Lat: {location.lat.toFixed(5)}, Lng: {location.lng.toFixed(5)}
                          </p>
                        </div>
                        <button onClick={() => setLocation(null)} className="text-slate-500 hover:text-slate-300 text-sm">Remove</button>
                      </div>
                       <div className="mt-3 rounded-lg overflow-hidden border border-slate-600">
                          <iframe
                            title="Location Map"
                            width="100%"
                            height="150"
                            style={{ border: 0 }}
                            loading="lazy"
                            allowFullScreen
                            src={`https://www.google.com/maps/embed/v1/view?key=${process.env.API_KEY}&center=${location.lat},${location.lng}&zoom=15`}
                          ></iframe>
                        </div>
                    </div>
                  )}
              </div>

              <button
                onClick={handleAnalyzeClick}
                disabled={imageFiles.length === 0 || isLoading}
                className="w-full bg-cyan-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 flex items-center justify-center"
              >
                Analyze Damage
              </button>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="text-center">
            <Spinner />
            <p className="mt-4 text-lg text-cyan-400 animate-pulse">{progressMessage}</p>
          </div>
        )}

        {error && (
            <div className="max-w-3xl mx-auto bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg relative" role="alert">
                <strong className="font-bold">Error: </strong>
                <span className="block sm:inline">{error}</span>
                 <button onClick={() => setError(null)} className="absolute top-0 bottom-0 right-0 px-4 py-3">
                    <svg className="fill-current h-6 w-6 text-red-400" role="button" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>Close</title><path d="M14.348 14.849a1.2 1.2 0 0 1-1.697 0L10 11.819l-2.651 3.029a1.2 1.2 0 1 1-1.697-1.697l2.758-3.15-2.759-3.152a1.2 1.2 0 1 1 1.697-1.697L10 8.183l2.651-3.031a1.2 1.2 0 1 1 1.697 1.697l-2.758 3.152 2.758 3.15a1.2 1.2 0 0 1 0 1.698z"/></svg>
                </button>
            </div>
        )}

        {analysisResult && (
          <div className="space-y-8">
            <div className="flex justify-center">
                <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 flex items-center space-x-3">
                    <InfoIcon/>
                    <p className="text-slate-300">Analysis complete. Review your results and ask follow-up questions below.</p>
                </div>
            </div>
            <ResultCard result={analysisResult} />
            {imageFiles.length > 0 && (
              <MapComparison
                afterImageUrl={URL.createObjectURL(imageFiles[0])}
                beforeImageUrl={beforeImageUrl}
              />
            )}
            <Chatbot analysisResult={analysisResult} />
            <div className="text-center pt-4 space-y-6">
                <div className="flex flex-col md:flex-row justify-center gap-4">
                    <button
                        onClick={handleDownloadReport}
                        disabled={!analysisResult}
                        className="inline-flex items-center justify-center bg-cyan-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors duration-300"
                    >
                        <DownloadIcon />
                        Download Report (.txt)
                    </button>
                    <button
                        onClick={handleDownloadImage}
                        disabled={!beforeImageUrl}
                        className="inline-flex items-center justify-center bg-cyan-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors duration-300"
                    >
                        <DownloadIcon />
                        Download 'Before' Image
                    </button>
                </div>
                <button
                    onClick={resetState}
                    className="bg-slate-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-slate-600 transition-colors duration-300"
                >
                    Start New Analysis
                </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
