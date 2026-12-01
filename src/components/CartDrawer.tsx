import { X, Trash2, Plus, Minus, ShoppingBag } from 'lucide-react';
import { useCart } from '../contexts/CartContext';
import { Link, useNavigate } from 'react-router-dom';

export default function CartDrawer() {
  const { cart, removeFromCart, updateQuantity, totalPrice, isCartOpen, setIsCartOpen } = useCart();
  const navigate = useNavigate();

  if (!isCartOpen) return null;

  const handleCheckout = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <>
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 w-full md:w-[400px] bg-white border-l border-[#171717]/10 shadow-xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 h-16 border-b border-[#171717]/8">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#dc2626]" strokeWidth={1.5} />
            <h2 className="text-[16px] font-medium text-[#171717]">Cart</h2>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="text-[#737373] hover:text-[#171717] transition-colors p-2 hover:bg-[#f4f4f5] rounded-lg"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-[#737373] space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#171717]/15" strokeWidth={1.5} />
              <p className="text-[14px] text-[#525252]">Your cart is empty</p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="text-[#dc2626] hover:text-[#b91c1c] font-medium text-[13px]"
              >
                Continue shopping
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} className="flex gap-4 p-3 rounded-xl border border-[#171717]/8 bg-[#fafafa]">
                <div className="h-20 w-20 bg-white rounded-lg flex items-center justify-center border border-[#171717]/8 shrink-0 overflow-hidden p-1.5">
                  {item.image ? (
                    <img src={item.image} alt={item.title} className="w-full h-full object-contain" />
                  ) : (
                    <span className="text-[11px] font-mono text-[#737373]">No image</span>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <Link
                      to={`/products/${item.id}`}
                      onClick={() => setIsCartOpen(false)}
                      className="text-[14px] font-medium text-[#171717] hover:text-[#dc2626] transition-colors line-clamp-1"
                    >
                      {item.title}
                    </Link>
                    <div className="text-[#171717] font-mono font-medium text-[13px] mt-1 tabular-nums">
                      ₹{item.price.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-1 bg-white rounded-lg border border-[#171717]/10 px-1.5 h-8">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="text-[#525252] hover:text-[#171717] transition-colors w-6 h-6 flex items-center justify-center"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                      <span className="text-[13px] font-mono font-medium text-[#171717] w-6 text-center tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={item.stock !== undefined && item.quantity >= item.stock}
                        className={`transition-colors w-6 h-6 flex items-center justify-center ${
                          item.stock !== undefined && item.quantity >= item.stock
                            ? 'text-[#737373]/40 cursor-not-allowed'
                            : 'text-[#525252] hover:text-[#171717]'
                        }`}
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="text-[#737373] hover:text-[#dc2626] transition-colors p-1.5 rounded-lg"
                      title="Remove item"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-[#171717]/8 bg-[#fafafa]">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[14px] text-[#525252]">Subtotal</span>
              <span className="text-[18px] font-mono font-semibold text-[#171717] tabular-nums">
                ₹{totalPrice.toLocaleString('en-IN')}
              </span>
            </div>

            <button
              onClick={handleCheckout}
              className="w-full bg-[#dc2626] hover:bg-[#b91c1c] text-white h-11 rounded-lg text-[14px] font-medium transition-colors duration-150"
            >
              Proceed to checkout
            </button>
          </div>
        )}
      </div>
    </>
  );
}
