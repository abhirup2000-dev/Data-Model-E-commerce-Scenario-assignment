const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const OrderItemSchema = new Schema(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "order",
      required: true,
    },
    productId: { type: Schema.Types.ObjectId, ref: "product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const OrderItemModel = mongoose.model("orderItem", OrderItemSchema);

module.exports = OrderItemModel;