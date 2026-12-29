import React from 'react';
import { Info, CheckCircle2 } from 'lucide-react';

interface RichTextRendererProps {
  content: string;
  className?: string;
}

export const RichTextRenderer: React.FC<RichTextRendererProps> = ({ content, className = '' }) => {
  if (!content || !content.trim()) {
    return null;
  }

  // Helper to format inline bold (**text**) and italic (*text*)
  const formatInline = (text: string) => {
    // Split by markdown bold (**...**)
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={idx} className="italic text-slate-800">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let inBulletList = false;
  let bulletItems: React.ReactNode[] = [];

  const flushBullets = () => {
    if (inBulletList && bulletItems.length > 0) {
      elements.push(
        <ul key={`ul-${elements.length}`} className="space-y-1.5 my-2.5 pl-1">
          {bulletItems}
        </ul>
      );
      bulletItems = [];
      inBulletList = false;
    }
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    if (!trimmed) {
      flushBullets();
      elements.push(<div key={`space-${index}`} className="h-2" />);
      return;
    }

    // Heading 1 (# ...)
    if (trimmed.startsWith('# ')) {
      flushBullets();
      elements.push(
        <h2
          key={`h1-${index}`}
          className="text-lg sm:text-xl font-black text-slate-900 mt-4 mb-2 pb-1 border-b border-emerald-100 flex items-center gap-2"
        >
          <span className="w-1.5 h-5 bg-emerald-600 rounded-full inline-block shrink-0" />
          <span>{formatInline(trimmed.replace(/^#\s+/, ''))}</span>
        </h2>
      );
      return;
    }

    // Heading 2 (## ...)
    if (trimmed.startsWith('## ')) {
      flushBullets();
      elements.push(
        <h3
          key={`h2-${index}`}
          className="text-base sm:text-lg font-bold text-emerald-950 mt-3.5 mb-1.5 flex items-center gap-2"
        >
          <span className="w-1.5 h-4 bg-emerald-500 rounded-full inline-block shrink-0" />
          <span>{formatInline(trimmed.replace(/^##\s+/, ''))}</span>
        </h3>
      );
      return;
    }

    // Heading 3 (### ...)
    if (trimmed.startsWith('### ')) {
      flushBullets();
      elements.push(
        <h4
          key={`h3-${index}`}
          className="text-sm sm:text-base font-bold text-slate-800 mt-2.5 mb-1"
        >
          {formatInline(trimmed.replace(/^###\s+/, ''))}
        </h4>
      );
      return;
    }

    // Callout box (> ...)
    if (trimmed.startsWith('>')) {
      flushBullets();
      const calloutText = trimmed.replace(/^>\s*/, '');
      elements.push(
        <div
          key={`callout-${index}`}
          className="p-3.5 my-3 bg-amber-50/70 border-l-4 border-amber-500 rounded-r-2xl text-xs sm:text-sm text-amber-950 leading-relaxed flex items-start gap-2.5 shadow-2xs"
        >
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">{formatInline(calloutText)}</div>
        </div>
      );
      return;
    }

    // Bullet points (• or - or *)
    if (/^[•\-\*]\s+/.test(trimmed)) {
      inBulletList = true;
      const bulletText = trimmed.replace(/^[•\-\*]\s+/, '');
      bulletItems.push(
        <li key={`bullet-${index}`} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-1" />
          <span className="flex-1">{formatInline(bulletText)}</span>
        </li>
      );
      return;
    }

    // Numbered list item (e.g., 1. or १.)
    if (/^(\d+|[०-९]+)[\.\)]\s+/.test(trimmed)) {
      flushBullets();
      const numMatch = trimmed.match(/^(\d+|[०-९]+)[\.\)]\s+/);
      const prefix = numMatch ? numMatch[0] : '';
      const text = trimmed.slice(prefix.length);
      elements.push(
        <div key={`num-${index}`} className="flex items-start gap-2 text-xs sm:text-sm text-slate-800 my-1 pl-1 leading-relaxed">
          <span className="font-bold text-emerald-700 shrink-0">{prefix}</span>
          <span className="flex-1">{formatInline(text)}</span>
        </div>
      );
      return;
    }

    // Standard paragraph
    flushBullets();
    elements.push(
      <p key={`p-${index}`} className="text-xs sm:text-sm text-slate-700 leading-relaxed my-1">
        {formatInline(trimmed)}
      </p>
    );
  });

  flushBullets();

  return <div className={`space-y-1 ${className}`}>{elements}</div>;
};
