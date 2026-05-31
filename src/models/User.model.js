const bcrypt = require('bcryptjs');
const {Schema, model} = require('mongoose')

const userSchema = new Schema({
    first_name:{
        type:String,
        required:true
    },
    phone:{
        type:String,
        required:true,
        unique:true,
        validate: {
            validator: function(v){
                const str = String(v || '');
                const digits = str.replace(/\D/g, '');
                if (!digits) return false;
                return /^(?:998\d{9}|0\d{9}|\d{9})$/.test(digits);
            },
            message: props => `${props.value} is not a valid Uzbek phone number`
        }
    },
    password: {
        type: String,
        required: [true, 'Parol kerak'],
        minlength: [6, 'Parol kamida 6 belgidan iborat bo\'lishi kerak'],
        select: false,
    },
    shopAddress: {
        type: String,
        trim: true,
    },
    customerType: {
        type: String,
        enum: ['wholesale', 'retail'],
        default: null,
    },
    location: {
        latitude: { type: Number },
        longitude: { type: Number },
        address: { type: String, trim: true },
        updatedAt: { type: Date },
    },
    role:{
        type:String,
        enum:["admin", "user"],
        default: 'user',
    },
    isActive:{
        type:Boolean,
        default:true,
    },
    isApproved:{
        type:Boolean,
        default:false,
    },
    telegramId: {
        type: Number,
        unique: true,
        sparse: true,
        index: true,
    },
    telegramUsername: {
        type: String,
        trim: true,
    },
    cart: [{
        product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        name: { type: String },
        price: { type: Number },
        qty: { type: Number, default: 1 },
        addedAt: { type: Date, default: Date.now }
    }],
},{
    timestamps: true
})

// Instance methods for cart management
userSchema.methods.addToCart = async function ({ productId, name, price, qty = 1 }) {
    const pid = String(productId);
    const idx = this.cart.findIndex(c => String(c.product) === pid);
    if (idx > -1) {
        this.cart[idx].qty = (this.cart[idx].qty || 0) + qty;
        this.cart[idx].addedAt = new Date();
    } else {
        this.cart.push({ product: productId, name, price, qty, addedAt: new Date() });
    }
    return this.save();
}

userSchema.methods.removeFromCart = async function (productId) {
    const pid = String(productId);
    this.cart = this.cart.filter(c => String(c.product) !== pid);
    return this.save();
}

userSchema.methods.clearCart = async function () {
    this.cart = [];
    return this.save();
}

userSchema.pre('save', async function() {
    if (!this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = model('User', userSchema)