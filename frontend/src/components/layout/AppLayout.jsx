import { Outlet } from 'react-router-dom';
import { MethodologyFooter } from '../common/MethodologyFooter';
import { Header } from './Header';

export function AppLayout() {
  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#F5F3ED] text-[#202420]">
      <Header />

      <main className="mx-auto w-full max-w-[1520px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <Outlet />
        <MethodologyFooter />
      </main>
    </div>
  );
}
