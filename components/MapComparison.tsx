import React from 'react';
import { Spinner } from './Spinner';

interface MapComparisonProps {
  afterImageUrl?: string;
  beforeImageUrl: string | null;
}

const ImageCard: React.FC<{ title: string; imageUrl: string | null, isBefore?: boolean }> = ({ title, imageUrl, isBefore = false }) => (
    <div className="w-full">
        <h3 className={`text-lg font-bold mb-3 text-center ${isBefore ? 'text-green-400' : 'text-orange-400'}`}>{title}</h3>
        <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden border-2 border-slate-700 flex items-center justify-center">
            {imageUrl ? (
                <img src={imageUrl} alt={title} className="w-full h-full object-cover" />
            ) : (
                <div className="text-center">
                    <Spinner />
                    <p className="mt-2 text-slate-400">Generating visualization...</p>
                </div>
            )}
        </div>
    </div>
);

export const MapComparison: React.FC<MapComparisonProps> = ({ afterImageUrl, beforeImageUrl }) => {
  return (
    <div className="bg-slate-800/50 rounded-2xl shadow-2xl p-6 md:p-8 border border-slate-700">
        <h2 className="text-2xl font-bold text-center text-cyan-400 mb-6">Situational Comparison</h2>
        <div className="flex flex-col md:flex-row gap-6 md:gap-8 justify-center items-center">
            <ImageCard title="Before Disaster (AI Generated)" imageUrl={beforeImageUrl} isBefore={true} />
            <ImageCard title="After Disaster (Your Photo)" imageUrl={afterImageUrl || null} />
        </div>
    </div>
  );
};