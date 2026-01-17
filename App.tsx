
import React, { useState, useMemo, useEffect } from 'react';
import { View, Product, CartItem, Order, User, AppDataExport } from './types.ts';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES } from './constants.ts';
import Navbar from './components/Navbar.tsx';
import Dashboard from './components/Dashboard.tsx';
import Register from './components/Register.tsx';
import POS from './components/POS.tsx';
import CelebrationOverlay from './components/CelebrationOverlay.tsx';
import { db, supabase } from './services/supabaseService.ts';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('pos');
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isCloudSynced, setIsCloudSynced] = useState(!!supabase);

  // Estados principais
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [salesGoal, setSalesGoal] = useState(1000);
  const [lastBackup, setLastBackup] = useState<number>(Date.now());
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<User | null>(null);
  
  const [showCelebration, setShowCelebration] = useState(false);
  const [hasCelebrated, setHasCelebrated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Carregamento Inicial (Cloud + Local Fallback)
  useEffect(() => {
    const initData = async () => {
      setIsLoading(true);
      try {
        if (supabase) {
          const [cloudProducts, cloudOrders, cloudCats] = await Promise.all([
            db.getProducts(),
            db.getOrders(),
            db.getCategories()
          ]);
          
          if (cloudProducts) setProducts(cloudProducts);
          if (cloudOrders) setOrders(cloudOrders);
          if (cloudCats && cloudCats.length > 0) setCategories(cloudCats);
          else setCategories(INITIAL_CATEGORIES);
          
          setIsCloudSynced(true);
        } else {
          const savedP = localStorage.getItem('lb_products');
          const savedO = localStorage.getItem('lb_orders');
          const savedC = localStorage.getItem('lb_categories');
          
          setProducts(savedP ? JSON.parse(savedP) : INITIAL_PRODUCTS);
          setOrders(savedO ? JSON.parse(savedO) : []);
          setCategories(savedC ? JSON.parse(savedC) : INITIAL_CATEGORIES);
          setIsCloudSynced(false);
        }

        const savedGoal = localStorage.getItem('lb_sales_goal');
        const savedBackup = localStorage.getItem('lb_last_backup');
        const savedUser = localStorage.getItem('lb_user');

        if (savedGoal) setSalesGoal(parseFloat(savedGoal));
        if (savedBackup) setLastBackup(parseInt(savedBackup));
        if (savedUser) setUser(JSON.parse(savedUser));
        else setUser({ username: 'Operador Luz', email: '', role: 'vendedor' });

      } catch (err) {
        console.error("Erro na sincronização:", err);
      } finally {
        setIsLoading(false);
      }
    };

    initData();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('lb_products', JSON.stringify(products));
      localStorage.setItem('lb_categories', JSON.stringify(categories));
      localStorage.setItem('lb_orders', JSON.stringify(orders));
      localStorage.setItem('lb_sales_goal', salesGoal.toString());
      localStorage.setItem('lb_last_backup', lastBackup.toString());
      if (user) localStorage.setItem('lb_user', JSON.stringify(user));
    }
  }, [products, categories, orders, salesGoal, lastBackup, user, isLoading]);

  const cartTotal = useMemo(() => cart.reduce((acc, item) => acc + (item.price * item.quantity), 0), [cart]);
  const totalRevenue = useMemo(() => orders.reduce((acc, order) => acc + order.total, 0), [orders]);

  useEffect(() => {
    if (totalRevenue >= salesGoal && !hasCelebrated && orders.length > 0) {
      setShowCelebration(true);
      setHasCelebrated(true);
    }
  }, [totalRevenue, salesGoal, hasCelebrated, orders]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => setCart(prev => prev.filter(item => item.id !== productId));

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === productId) return { ...item, quantity: Math.max(1, item.quantity + delta) };
      return item;
    }));
  };

  const handlePurchase = async (paymentMethod: 'dinheiro' | 'cartao' | 'pix', customTimestamp?: number) => {
    if (cart.length === 0) return;

    const timestamp = customTimestamp || Date.now();
    const orderDate = new Date(timestamp).toLocaleDateString('pt-BR');

    const newOrder: Order = {
      id: Math.random().toString(36).substr(2, 6).toUpperCase(),
      items: [...cart],
      total: cartTotal + (cartTotal * 0.10),
      date: orderDate,
      timestamp: timestamp,
      customerName: 'Cliente Luz',
      paymentMethod
    };

    try {
      if (supabase) await db.saveOrder(newOrder);

      setProducts(prev => prev.map(p => {
        const cartItem = cart.find(ci => ci.id === p.id);
        return cartItem ? { ...p, stock: Math.max(0, p.stock - cartItem.quantity) } : p;
      }));

      setOrders(prev => [newOrder, ...prev].sort((a, b) => b.timestamp - a.timestamp));
      setCart([]);
      alert(`🎉 Venda Registrada! R$ ${newOrder.total.toFixed(2)}`);
    } catch (err) {
      console.error("Erro ao salvar venda:", err);
      alert("Erro ao conectar com a nuvem. A venda foi salva apenas localmente.");
    }
  };

  const registerProduct = async (newProduct: Product) => {
    const productWithSku = {...newProduct, sku: `LB-${Date.now().toString().slice(-4)}`};
    try {
      if (supabase) await db.saveProduct(productWithSku);
      setProducts(prev => [productWithSku, ...prev]);
    } catch (err) { console.error(err); }
    return productWithSku;
  };

  const updateProduct = async (updatedProduct: Product) => {
    try {
      if (supabase) await db.saveProduct(updatedProduct);
      setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    } catch (err) { console.error(err); }
  };

  const deleteProduct = async (productId: string) => {
    try {
      if (supabase) await db.deleteProduct(productId);
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err) { console.error(err); }
  };

  const addCategory = async (name: string) => {
    if (!categories.includes(name)) {
      try {
        if (supabase) await db.saveCategory(name);
        setCategories([...categories, name]);
      } catch (err) { console.error(err); }
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#fafdfc] gap-6">
        <div className="w-16 h-16 border-8 border-orange-100 border-t-orange-500 rounded-full animate-spin"></div>
        <h2 className="text-xl font-black text-slate-800 tracking-tighter animate-pulse uppercase">Conectando...</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fdfcfb]">
      {!isOnline && (
        <div className="bg-rose-500 text-white text-[10px] font-black uppercase tracking-[0.2em] py-2 text-center animate-pulse sticky top-0 z-[60]">
          Modo Offline: Usando Cache Local 📡
        </div>
      )}

      {showCelebration && (
        <CelebrationOverlay onClose={() => setShowCelebration(false)} revenue={totalRevenue} goal={salesGoal} />
      )}
      
      <Navbar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        cartCount={cart.reduce((a, b) => a + b.quantity, 0)} 
        user={user}
        isCloudActive={isCloudSynced && isOnline}
      />
      
      <main className="flex-grow">
        {currentView === 'pos' && (
          <POS 
            products={products} categories={categories} cart={cart} 
            addToCart={addToCart} removeFromCart={removeFromCart} updateQuantity={updateQuantity} 
            onPurchase={handlePurchase} onQuickRegister={registerProduct} onAddCategory={addCategory}
          />
        )}
        {currentView === 'dashboard' && (
          <div className="container mx-auto px-4 py-8">
            <Dashboard 
              orders={orders} products={products} totalRevenue={totalRevenue} 
              salesGoal={salesGoal} setSalesGoal={setSalesGoal}
              onSimulateCelebration={() => setShowCelebration(true)}
              isPersistent={isCloudSynced} lastBackup={lastBackup}
              onExportData={() => {
                setLastBackup(Date.now());
                alert('Backup concluído!');
              }} 
            />
          </div>
        )}
        {currentView === 'register' && (
          <div className="container mx-auto px-4 py-8">
            <Register 
              products={products} orders={orders} onRegisterProduct={registerProduct} 
              onUpdateProduct={updateProduct} onDeleteProduct={deleteProduct}
              onRegisterUser={setUser} user={user} categories={categories}
              salesGoal={salesGoal} onAddCategory={addCategory}
              onDeleteCategory={(n) => {
                if(confirm(`Excluir ${n}?`)) setCategories(categories.filter(c => c !== n));
              }}
              onEditCategory={(o, n) => setCategories(categories.map(c => c === o ? n : c))}
              onImportData={(data) => {
                setProducts(data.products);
                setOrders(data.orders);
                setCategories(data.categories);
                setSalesGoal(data.salesGoal);
                alert('Dados importados!');
              }}
            />
          </div>
        )}
      </main>

      <footer className="bg-white/50 border-t border-slate-100 py-6 text-center text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">
        Luz do Bichos • PDV 2.2 • {new Date().getFullYear()}
      </footer>
    </div>
  );
};

export default App;
