import React, { useState, useEffect, useRef } from 'react';
import type { AnalysisResult, ChatMessage } from '../types';
import { sendMessageStream } from '../services/geminiService';
import { BotIcon, SendIcon } from './icons';

interface ChatbotProps {
    analysisResult: AnalysisResult;
}

const TypingIndicator: React.FC = () => (
    <div className="flex items-center space-x-1">
        <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
        <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
        <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
    </div>
);

export const Chatbot: React.FC<ChatbotProps> = ({ analysisResult }) => {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const initialMessage: ChatMessage = {
            role: 'model',
            text: `I have analyzed the provided images and description. The severity is assessed as **${analysisResult.severity}**. My immediate guidance is: *"${analysisResult.actionableGuidance.join('", "')}"*. How can I help you further?`
        };
        setMessages([initialMessage]);
    }, [analysisResult]);

    useEffect(() => {
        chatContainerRef.current?.scrollTo({
            top: chatContainerRef.current.scrollHeight,
            behavior: 'smooth'
        });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: ChatMessage = { role: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const stream = await sendMessageStream(input);
            let responseText = '';
            
            // Prepare for streaming
            setMessages(prev => [...prev, { role: 'model', text: '' }]);

            for await (const chunk of stream) {
                responseText += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1] = { role: 'model', text: responseText };
                    return newMessages;
                });
            }
        } catch (error) {
            console.error(error);
            const errorMessage: ChatMessage = {
                role: 'model',
                text: 'Sorry, I encountered an error. Please try again.'
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-slate-800/50 rounded-2xl shadow-2xl border border-slate-700 max-w-3xl mx-auto">
            <h2 className="text-xl font-bold text-center text-cyan-400 p-4 border-b border-slate-700">
                Ask Follow-up Questions
            </h2>
            <div ref={chatContainerRef} className="p-4 h-80 overflow-y-auto space-y-4">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                        {msg.role === 'model' && (
                           <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center flex-shrink-0">
                                <BotIcon className="w-5 h-5 text-cyan-400" />
                            </div>
                        )}
                        <div className={`max-w-md p-3 rounded-lg ${msg.role === 'user' ? 'bg-cyan-800' : 'bg-slate-700'}`}>
                            <p className="text-sm" dangerouslySetInnerHTML={{ __html: msg.text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>') }} />
                        </div>
                    </div>
                ))}
                {isLoading && messages[messages.length - 1]?.role !== 'model' && (
                    <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center flex-shrink-0">
                            <BotIcon className="w-5 h-5 text-cyan-400" />
                        </div>
                        <div className="bg-slate-700 p-3 rounded-lg">
                           <TypingIndicator />
                        </div>
                    </div>
                )}
            </div>
            <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-700 flex items-center gap-3">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about safety, next steps, etc."
                    className="flex-grow bg-slate-900 border border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition duration-200 placeholder-slate-500"
                    disabled={isLoading}
                    aria-label="Chat input"
                />
                <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="bg-cyan-600 text-white p-3 rounded-lg hover:bg-cyan-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors duration-300"
                    aria-label="Send message"
                >
                    <SendIcon className="w-6 h-6" />
                </button>
            </form>
        </div>
    );
};
