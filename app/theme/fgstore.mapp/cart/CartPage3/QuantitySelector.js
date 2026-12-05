import React from 'react';
import { MAX_PRODUCT_QUANTITY } from "@/app/(core)/utils/product/productQuantity";
import './smr3_cartPage.scss';

const QuantitySelector = ({ selectedItem, qtyCount, handleIncrement, handleDecrement, }) => {

  return (
    <div className="smr3_cart-quantity">
      <button className="bttn bttn-left" onClick={() => handleDecrement(selectedItem)} disabled={!selectedItem || selectedItem.Quantity <= 1}>
        <span>-</span> 
      </button>
      <input
        type="number"
        className="input"
        id="input"
        value={selectedItem?.Quantity}
        readOnly
      />
      <button className="bttn bttn-right" onClick={() => handleIncrement(selectedItem)} disabled={!selectedItem || selectedItem.Quantity >= MAX_PRODUCT_QUANTITY}>
        <span>+</span>
      </button>
    </div>
  );
};

export default QuantitySelector;
