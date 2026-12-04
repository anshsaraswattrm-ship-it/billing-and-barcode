import React from 'react';

const Footer = () => (
  <footer className="bg-white border-t border-stone-200 px-6 py-3 text-xs text-stone-500 flex items-center justify-between">
    <span>© {new Date().getFullYear()} Shreedha. All rights reserved.</span>
    <span className="font-semibold text-stone-600">version 1.0.0</span>
  </footer>
);

export default Footer;