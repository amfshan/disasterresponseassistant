
import React from 'react';
import type { AnalysisResult } from '../types';
import { Severity } from '../types';
import { AlertIcon, CheckCircleIcon, ExclamationIcon, ShieldIcon } from './icons';

interface ResultCardProps {
  result: AnalysisResult;
}

const severityConfig = {
  [Severity.Low]: {
    label: 'Low Severity',
    color: 'text-green-400',
    bgColor: 'bg-green-900/50',
    borderColor: 'border-green-700',
    icon: <CheckCircleIcon className="w-6 h-6" />,
  },
  [Severity.Medium]: {
    label: 'Medium Severity',
    color: 'text-yellow-400',
    bgColor: 'bg-yellow-900/50',
    borderColor: 'border-yellow-700',
    icon: <ExclamationIcon className="w-6 h-6" />,
  },
  [Severity.High]: {
    label: 'High Severity',
    color: 'text-orange-400',
    bgColor: 'bg-orange-900/50',
    borderColor: 'border-orange-700',
    icon: <AlertIcon className="w-6 h-6" />,
  },
  [Severity.Critical]: {
    label: 'Critical Severity',
    color: 'text-red-400',
    bgColor: 'bg-red-900/50',
    borderColor: 'border-red-700',
    icon: <AlertIcon className="w-6 h-6" />,
  },
};


export const ResultCard: React.FC<ResultCardProps> = ({ result }) => {
    const config = severityConfig[result.severity] || severityConfig[Severity.Medium];

    return (
    <div className="bg-slate-800/50 rounded-2xl shadow-2xl p-6 md:p-8 border border-slate-700">
        <div className={`flex items-center space-x-3 p-3 rounded-lg mb-6 border ${config.borderColor} ${config.bgColor}`}>
            <span className={config.color}>{config.icon}</span>
            <h3 className={`text-xl font-bold ${config.color}`}>{config.label}</h3>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
            <div>
                <h4 className="text-lg font-semibold text-cyan-400 mb-2">Damage Assessment</h4>
                <p className="text-slate-300 leading-relaxed">{result.damageAssessment}</p>
            </div>
            <div>
                <h4 className="text-lg font-semibold text-cyan-400 mb-2">Immediate Safety Guidance</h4>
                <ul className="space-y-3">
                    {result.actionableGuidance.map((step, index) => (
                        <li key={index} className="flex items-start">
                            <ShieldIcon className="w-5 h-5 text-cyan-500 mr-3 mt-1 flex-shrink-0" />
                            <span className="text-slate-300">{step}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    </div>
    );
};
