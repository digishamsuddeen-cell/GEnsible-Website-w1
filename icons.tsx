const I = ({ children, size = 20 }: { children: React.ReactNode; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" strokeLinejoin="miter" aria-hidden>{children}</svg>
);
type P = { size?: number };
export const MenuIcon = (p: P) => <I {...p}><path d="M4 7h16M4 12h16M4 17h16" /></I>;
export const CloseIcon = (p: P) => <I {...p}><path d="M5 5l14 14M19 5L5 19" /></I>;
export const UserIcon = (p: P) => <I {...p}><path d="M9 4h6l2 2v4l-2 2H9l-2-2V6zM4 20v-2l3-3h10l3 3v2" /></I>;
export const BagIcon = (p: P) => <I {...p}><path d="M4 8h16l-1 12H5zM8 8V6l2-2h4l2 2v2" /></I>;
export const SearchIcon = (p: P) => <I {...p}><path d="M8 4h5l4 4v5l-4 4H8l-4-4V8zM15.5 15.5L21 21" /></I>;
export const ChevronIcon = (p: P) => <I {...p}><path d="M6 9l6 6 6-6" /></I>;
export const HeartIcon = ({ filled, size = 20 }: P & { filled?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M12 20l-8-8V7l3-3h3l2 3 2-3h3l3 3v5z" /></svg>
);
export const PlusIcon = (p: P) => <I {...p}><path d="M12 5v14M5 12h14" /></I>;
export const MinusIcon = (p: P) => <I {...p}><path d="M5 12h14" /></I>;
export const WhatsAppIcon = ({ size = 24 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-1.500-.700-2.400-1.300-3.400-3-.3-.4.300-.4.700-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.300-.8.900-1 1.900-.5 3.100a9.600 9.600 0 0 0 5.200 4.700c1.500.6 2.100.5 2.800.4.500-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.1-1.200 0-.1-.2-.2-.4-.300z" /></svg>
);
