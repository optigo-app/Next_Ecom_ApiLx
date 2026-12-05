import React from 'react';
import { MAX_PRODUCT_QUANTITY } from "@/app/(core)/utils/product/productQuantity";
import './smr_cartPageB2c.scss';

const QuantitySelector = ({ cartData, qtyCount, handleIncrement, handleDecrement, }) => {

  return (
    <div className="smr_cartB2c-quantity">
      <button className="bttn bttn-left" onClick={() => handleDecrement(cartData)} disabled={!cartData || cartData.Quantity <= 1}>
        <span>-</span>
      </button>
      <input
        type="number"
        className="input"
        id="input"
        value={cartData?.Quantity}
        readOnly
      />
      <button className="bttn bttn-right" onClick={() => handleIncrement(cartData)} disabled={!cartData || cartData.Quantity >= MAX_PRODUCT_QUANTITY}>
        <span>+</span>
      </button>
    </div>
  );
};

export default QuantitySelector;
