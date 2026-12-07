import React, { useState, useEffect } from 'react';
import { Sparkles } from 'lucide-react';

const STUDENT_QUOTES = [
  'Previous Year Questions are the real syllabus.',
  'Unit 5 is always "I will read it on the bus."',
  'Coffee: turning "I am cooked" into "I might pass."',
  'If Q3 repeated in 2022 and 2023, it is legally required in 2024.',
  'One solved PYQ at 2 AM is worth ten unread lecture slides.',
];

export const StudentQuotesTicker: React.FC = () => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIdx((prev) => (prev + 1) % STUDENT_QUOTES.length);
    }, 6500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 text-[11px] text-indigo-800 dark:text-indigo-200 font-medium">
      <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
      <span className="truncate">{STUDENT_QUOTES[idx]}</span>
    </div>
  );
};
