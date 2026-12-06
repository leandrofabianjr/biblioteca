'use client';

export default function TestError() {
  return (
    <button
      onClick={() => {
        throw new Error('Test error from Next.js App Router');
      }}
    >
      Trigger Test Error
    </button>
  );
}