'use strict';

function Message() {}

Message.GENERATE_TO_OBJECT = true;

Message.initialize = function (msg, data) {
    msg.fields = {};
    if (Array.isArray(data)) {
        msg.fields = data;
    }
};

Message.getField = function (msg, field) {
    if (!msg.fields || Array.isArray(msg.fields)) {
        return undefined;
    }
    return msg.fields[field];
};

Message.getFieldWithDefault = function (msg, field, fallback) {
    const value = Message.getField(msg, field);
    return value == null ? fallback : value;
};

Message.getBooleanFieldWithDefault = function (msg, field, fallback) {
    const value = Message.getField(msg, field);
    return value == null ? fallback : !!value;
};

Message.getFloatingPointFieldWithDefault = function (msg, field, fallback) {
    const value = Message.getField(msg, field);
    return value == null ? fallback : value;
};

Message.getWrapperField = function (msg, ctor, field) {
    return Message.getField(msg, field);
};

Message.setWrapperField = function (msg, field, value) {
    if (!msg.fields || Array.isArray(msg.fields)) {
        msg.fields = {};
    }
    if (value == null) {
        delete msg.fields[field];
    } else {
        msg.fields[field] = value;
    }
    return msg;
};

function setProto3(msg, field, value) {
    if (!msg.fields || Array.isArray(msg.fields)) {
        msg.fields = {};
    }
    msg.fields[field] = value;
    return msg;
}

Message.setProto3IntField = setProto3;
Message.setProto3FloatField = setProto3;
Message.setProto3BooleanField = setProto3;
Message.setProto3StringField = setProto3;
Message.setProto3EnumField = setProto3;

function toBytes(source) {
    if (!source) {
        return new Uint8Array(0);
    }
    if (source instanceof Uint8Array) {
        return source;
    }
    if (source instanceof ArrayBuffer) {
        return new Uint8Array(source);
    }
    if (ArrayBuffer.isView(source)) {
        return new Uint8Array(source.buffer, source.byteOffset, source.byteLength);
    }
    return new Uint8Array(source);
}

function BinaryReader(bytes) {
    this.bytes = toBytes(bytes);
    this.pos = 0;
    this.field = 0;
    this.wire = 0;
}

BinaryReader.prototype.nextField = function () {
    if (this.pos >= this.bytes.length) {
        return false;
    }
    const tag = this.readVarint();
    this.field = tag >>> 3;
    this.wire = tag & 7;
    return true;
};

BinaryReader.prototype.isEndGroup = function () {
    return this.wire === 4;
};

BinaryReader.prototype.getFieldNumber = function () {
    return this.field;
};

BinaryReader.prototype.readVarint = function () {
    let result = 0;
    let shift = 0;
    while (this.pos < this.bytes.length) {
        const byte = this.bytes[this.pos++];
        result += (byte & 0x7f) * Math.pow(2, shift);
        if ((byte & 0x80) === 0) {
            return result >>> 0;
        }
        shift += 7;
        if (shift > 35) {
            break;
        }
    }
    throw new Error('Invalid protobuf varint');
};

BinaryReader.prototype.readUint32 = function () {
    return this.readVarint();
};

BinaryReader.prototype.readEnum = function () {
    return this.readVarint();
};

BinaryReader.prototype.readBool = function () {
    return this.readVarint() !== 0;
};

BinaryReader.prototype.readFloat = function () {
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset + this.pos, 4);
    this.pos += 4;
    return view.getFloat32(0, true);
};

BinaryReader.prototype.readDouble = function () {
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset + this.pos, 8);
    this.pos += 8;
    return view.getFloat64(0, true);
};

BinaryReader.prototype.readString = function () {
    const length = this.readVarint();
    const slice = this.bytes.subarray(this.pos, this.pos + length);
    this.pos += length;
    if (typeof TextDecoder !== 'undefined') {
        return new TextDecoder('utf-8').decode(slice);
    }
    let out = '';
    for (let i = 0; i < slice.length; i++) {
        out += String.fromCharCode(slice[i]);
    }
    return out;
};

BinaryReader.prototype.readMessage = function (msg, reader) {
    const length = this.readVarint();
    const end = this.pos + length;
    const nested = new BinaryReader(this.bytes.subarray(this.pos, end));
    reader(msg, nested);
    this.pos = end;
};

BinaryReader.prototype.skipField = function () {
    switch (this.wire) {
        case 0:
            this.readVarint();
            break;
        case 1:
            this.pos += 8;
            break;
        case 2: {
            const length = this.readVarint();
            this.pos += length;
            break;
        }
        case 3:
            while (this.nextField() && !this.isEndGroup()) {
                this.skipField();
            }
            break;
        case 5:
            this.pos += 4;
            break;
        default:
            break;
    }
};

function BinaryWriter() {
    this.bytes = [];
}

BinaryWriter.prototype.writeVarint = function (value) {
    let current = value >>> 0;
    while (current > 127) {
        this.bytes.push((current & 0x7f) | 0x80);
        current >>>= 7;
    }
    this.bytes.push(current);
};

BinaryWriter.prototype.writeTag = function (field, wire) {
    this.writeVarint((field << 3) | wire);
};

BinaryWriter.prototype.writeUint32 = function (field, value) {
    this.writeTag(field, 0);
    this.writeVarint(value);
};

BinaryWriter.prototype.writeEnum = function (field, value) {
    this.writeUint32(field, value);
};

BinaryWriter.prototype.writeBool = function (field, value) {
    this.writeTag(field, 0);
    this.writeVarint(value ? 1 : 0);
};

BinaryWriter.prototype.writeFloat = function (field, value) {
    this.writeTag(field, 5);
    const buffer = new ArrayBuffer(4);
    new DataView(buffer).setFloat32(0, value, true);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.length; i++) {
        this.bytes.push(bytes[i]);
    }
};

BinaryWriter.prototype.writeDouble = function (field, value) {
    this.writeTag(field, 1);
    const buffer = new ArrayBuffer(8);
    new DataView(buffer).setFloat64(0, value, true);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.length; i++) {
        this.bytes.push(bytes[i]);
    }
};

BinaryWriter.prototype.writeString = function (field, value) {
    const encoded = typeof TextEncoder !== 'undefined'
        ? new TextEncoder().encode(String(value))
        : Uint8Array.from(String(value), (ch) => ch.charCodeAt(0));
    this.writeTag(field, 2);
    this.writeVarint(encoded.length);
    for (let i = 0; i < encoded.length; i++) {
        this.bytes.push(encoded[i]);
    }
};

BinaryWriter.prototype.writeMessage = function (field, message, writerFn) {
    const nested = new BinaryWriter();
    writerFn(message, nested);
    const payload = nested.getResultBuffer();
    this.writeTag(field, 2);
    this.writeVarint(payload.length);
    for (let i = 0; i < payload.length; i++) {
        this.bytes.push(payload[i]);
    }
};

BinaryWriter.prototype.getResultBuffer = function () {
    return Uint8Array.from(this.bytes);
};

function inherits(child, parent) {
    child.prototype = Object.create(parent.prototype);
    child.prototype.constructor = child;
}

function exportSymbol(path, value, root) {
    const parts = String(path).split('.');
    let current = root || (typeof globalThis !== 'undefined' ? globalThis : {});
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        if (i === parts.length - 1 && value != null) {
            current[part] = value;
        } else if (!current[part] || typeof current[part] !== 'object') {
            current[part] = {};
        }
        current = current[part];
    }
}

const jspb = {
    Message,
    BinaryReader,
    BinaryWriter,
    ByteSource: null,
    inherits,
    exportSymbol,
    DEBUG: false,
    object: {
        extend(target, source) {
            Object.keys(source).forEach((key) => {
                target[key] = source[key];
            });
            return target;
        },
    },
};

module.exports = jspb;
