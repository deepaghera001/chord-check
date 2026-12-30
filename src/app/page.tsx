import AiProvider from '@/components/AiProvider';
import Tutor from '@/components/Tutor';

export default function Home() {
  return (
    <AiProvider>
      <header><h1>Chord Check</h1><p>Spell a chord, or play one and get its name.</p></header>
      <Tutor />
    </AiProvider>
  );
}
