export type Product = {
  slug: string;
  name: string;
  category: string;
  platform: string;
  extra: string;
  price: number;
  oldPrice: number;
  badge: string;
  color: string;
  copy: string;
};

export const products: Product[] = [
  { slug:"gold-scalper-pro-ea", name:"Gold Scalper Pro EA", category:"MT5 Expert Advisors", platform:"MT5", extra:"XAUUSD", price:49.99, oldPrice:69.99, badge:"Best Seller", color:"gold", copy:"High-probability EA for ultra-fast execution" },
  { slug:"smart-trend-ea", name:"Smart Trend EA", category:"MT5 Expert Advisors", platform:"MT5", extra:"Multi-Asset", price:59.99, oldPrice:79.99, badge:"Popular", color:"blue", copy:"Ride the trend with smart filters & risk control" },
  { slug:"smc-fvg-indicator", name:"SMC FVG Indicator", category:"MT5 Indicators", platform:"MT5", extra:"Multi-Asset", price:29.99, oldPrice:39.99, badge:"New", color:"purple", copy:"Smart Money Concepts with FVG detection" },
  { slug:"orb-strategy-pro", name:"ORB Strategy Pro", category:"TradingView Strategies", platform:"TradingView", extra:"Pine Script", price:24.99, oldPrice:34.99, badge:"Pine Script", color:"red", copy:"Opening Range Breakout for high probability trades" },
  { slug:"mt4-breakout-engine", name:"MT4 Breakout Engine", category:"MT4 Expert Advisors", platform:"MT4", extra:"FX Major Pairs", price:39.99, oldPrice:55.99, badge:"Featured", color:"gold", copy:"Flexible breakout automation for MT4 accounts" },
  { slug:"volume-flow-indicator", name:"Volume Flow Indicator", category:"TradingView Indicators", platform:"TradingView", extra:"Pine Script", price:19.99, oldPrice:29.99, badge:"New", color:"blue", copy:"Visualize volume pressure and market momentum" },
];
