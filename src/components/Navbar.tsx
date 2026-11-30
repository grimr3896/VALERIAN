import React from 'react';
import { PageType } from '../types';
import { ChefHat, Calendar, Users, MessageSquare, Menu, X, Info, Award, HelpCircle, Sun, Moon } from 'lucide-react';
import Logo from './Logo';

interface NavbarProps {
  currentPage: PageType;
  onPageChange: (page: PageType) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export default function Navbar({ currentPage, onPageChange, theme, onToggleTheme }: NavbarProps) {
  const [isOpen, setIsOpen] = React.useState(false);

  const navItems = [
    { id: 'home' as PageType, label: 'Home', icon: ChefHat },
    { id: 'events' as PageType, label: 'Events', icon: Calendar },
    { id: 'vendors' as PageType, label: 'Opportunity', icon: Users },
    { id: 'sponsorship-deck' as PageType, label: 'Sponsorship', icon: Award },
    { id: 'about' as PageType, label: 'About Us', icon: Info },
    { id: 'faq' as PageType, label: 'FAQ', icon: HelpCircle },
    { id: 'contact' as PageType, label: 'Contact', icon: MessageSquare },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-forest/95 dark:bg-[#0D1915]/95 backdrop-blur-md border-b border-gold/20 px-4 sm:px-6 lg:px-8 py-4 transition-colors duration-200">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Logo and Brand */}
        <button
          onClick={() => onPageChange('home')}
          className="flex items-center space-x-3 focus:outline-none group text-left shrink-0 cursor-pointer"
          id="nav-logo"
        >
          <Logo size="md" className="group-hover:scale-105" />
          <div>
            <span
              className="block font-serif text-xl font-bold tracking-widest text-cream uppercase leading-none group-hover:text-gold transition-colors duration-200 whitespace-nowrap"
              style={{ fontFamily: 'Cormorant Garamond' }}
            >
              valerianevents
            </span>
            <span
              className="block font-sans text-[10px] tracking-wider text-gold/80 uppercase mt-1 italic whitespace-nowrap"
              style={{ fontStyle: 'italic' }}
            >
              Where Flavor Meets Festival
            </span>
          </div>
        </button>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center space-x-5">
          <div className="flex space-x-1 p-1 bg-charcoal/30 dark:bg-black/30 rounded-full border border-gold/15">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onPageChange(item.id)}
                  id={`nav-link-${item.id}`}
                  className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-full font-sans text-xs font-semibold tracking-wider uppercase transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-gold text-forest shadow-md shadow-gold/20'
                      : 'text-cream/80 hover:text-cream hover:bg-white/5'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              id="theme-toggle-btn"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center space-x-1.5 px-3 py-2.5 rounded-xl border border-gold/30 bg-white/5 hover:bg-white/15 text-cream hover:text-gold text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-gold shrink-0" />
                  <span className="hidden xl:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-gold shrink-0" />
                  <span className="hidden xl:inline">Dark</span>
                </>
              )}
            </button>

            <button
              onClick={() => onPageChange('contact')}
              id="nav-apply-btn"
              className="relative overflow-hidden group px-4 py-2.5 rounded-xl bg-transparent border border-gold text-gold hover:text-forest font-sans text-xs font-bold tracking-widest transition-all duration-200 hover:bg-gold whitespace-nowrap shrink-0 cursor-pointer"
            >
              APPLY FOR OPPORTUNITY
            </button>
          </div>
        </div>

        {/* Mobile actions: theme toggle + menu button */}
        <div className="lg:hidden flex items-center space-x-2">
          <button
            type="button"
            onClick={onToggleTheme}
            id="mobile-theme-toggle-btn"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center p-2 rounded-lg border border-gold/30 text-gold hover:bg-white/10 focus:outline-none cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="inline-flex items-center justify-center p-2 rounded-lg text-cream/80 hover:text-cream hover:bg-white/5 focus:outline-none cursor-pointer"
            aria-expanded={isOpen}
            id="mobile-menu-toggle"
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="lg:hidden mt-4 pt-4 border-t border-gold/10 space-y-2 fade-in" id="mobile-menu-panel">
          <div className="grid grid-cols-1 gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onPageChange(item.id);
                    setIsOpen(false);
                  }}
                  id={`mobile-nav-link-${item.id}`}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-xl font-sans text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gold text-forest'
                      : 'text-cream/80 hover:text-cream hover:bg-white/5'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="pt-2">
            <button
              onClick={() => {
                onPageChange('contact');
                setIsOpen(false);
              }}
              id="mobile-nav-apply-btn"
              className="w-full flex items-center justify-center px-4 py-3 rounded-xl bg-gold hover:bg-gold/90 text-forest font-sans text-xs font-bold tracking-widest uppercase transition-colors duration-200 cursor-pointer"
            >
              APPLY FOR OPPORTUNITY
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
