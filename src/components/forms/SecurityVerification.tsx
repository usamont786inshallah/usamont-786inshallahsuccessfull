import React, { useState, useEffect } from 'react';
import { RotateCcw, ShieldCheck, AlertCircle } from 'lucide-react';

interface SecurityVerificationProps {
  onVerifyChange: (isVerified: boolean, answer: string, token: string) => void;
  error?: string;
}

export default function SecurityVerification({ onVerifyChange, error }: SecurityVerificationProps) {
  const [num1, setNum1] = useState(0);
  const [num2, setNum2] = useState(0);
  const [operator, setOperator] = useState<'+' | '-'>('+');
  const [userAnswer, setUserAnswer] = useState('');
  const [expectedAnswer, setExpectedAnswer] = useState(0);
  const [securityToken, setSecurityToken] = useState('');
  const [verified, setVerified] = useState(false);

  const generateChallenge = () => {
    const isAddition = Math.random() > 0.35;
    const n1 = Math.floor(Math.random() * 8) + 2; // 2 to 9
    const n2 = Math.floor(Math.random() * (isAddition ? 8 : n1)) + 1; // 1 to 8, or <= n1 for positive subtraction
    const op = isAddition ? '+' : '-';
    const ans = isAddition ? n1 + n2 : n1 - n2;
    
    // Create obfuscated challenge token
    const token = btoa(`${n1}:${op}:${n2}:${Date.now()}`);

    setNum1(n1);
    setNum2(n2);
    setOperator(op);
    setExpectedAnswer(ans);
    setSecurityToken(token);
    setUserAnswer('');
    setVerified(false);
    onVerifyChange(false, '', token);
  };

  useEffect(() => {
    generateChallenge();
  }, []);

  const handleAnswerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.trim();
    setUserAnswer(val);

    const numericVal = parseInt(val, 10);
    const isCorrect = !isNaN(numericVal) && numericVal === expectedAnswer;
    setVerified(isCorrect);
    onVerifyChange(isCorrect, val, securityToken);
  };

  return (
    <div className="p-4 rounded-2xl bg-[#FBFAF8] border border-slate-200 text-left space-y-3">
      <div className="flex items-center justify-between">
        <label htmlFor="security-math-input" className="text-xs font-bold uppercase tracking-wider text-[#012150] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#BC0605]" />
          <span>Security Verification</span>
        </label>
        <button
          type="button"
          onClick={generateChallenge}
          className="text-xs text-[#012150] hover:text-[#BC0605] inline-flex items-center gap-1 transition-colors font-medium p-1 rounded hover:bg-slate-100"
          title="Generate new arithmetic question"
          aria-label="Refresh security question"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="text-[11px]">New Question</span>
        </button>
      </div>

      <p className="text-xs text-[#475569]">
        Please solve the simple arithmetic problem below to verify you are a human visitor:
      </p>

      <div className="flex items-center gap-3">
        <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 font-mono text-base font-extrabold text-[#012150] tracking-wider select-none shadow-inner">
          {num1} {operator} {num2} = ?
        </div>

        <div className="relative flex-1 max-w-[140px]">
          <input
            id="security-math-input"
            type="number"
            inputMode="numeric"
            value={userAnswer}
            onChange={handleAnswerChange}
            placeholder="Your answer"
            required
            className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border transition-all focus:outline-none focus:ring-2 ${
              verified 
                ? 'border-emerald-500 bg-emerald-50/50 text-emerald-900 focus:ring-emerald-200'
                : error 
                  ? 'border-[#BC0605] bg-red-50/40 text-red-900 focus:ring-red-200'
                  : 'border-slate-200 bg-white text-[#0F172A] focus:ring-[#012150]/15 focus:border-[#012150]'
            }`}
          />
        </div>

        {verified && (
          <span className="text-xs font-bold text-emerald-600 inline-flex items-center gap-1">
            ✓ Verified
          </span>
        )}
      </div>

      {error && !verified && (
        <p className="text-xs text-[#BC0605] flex items-center gap-1 font-semibold">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
