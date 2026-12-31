namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using System.Globalization;
    using System.Text;

    /// <summary>
    /// A small JSON reader for test fixtures (objects, arrays, numbers, strings, true,
    /// false, null). Objects come back as dictionaries, arrays as lists, numbers as doubles.
    /// </summary>
    internal sealed class MiniJson
    {
        private readonly string _text;
        private int _pos;

        private MiniJson(string text)
        {
            _text = text;
        }

        public static object Parse(string text)
        {
            var reader = new MiniJson(text);
            object value = reader.ReadValue();
            reader.SkipSpace();
            if (reader._pos != text.Length)
            {
                throw reader.Error("trailing text");
            }

            return value;
        }

        private object ReadValue()
        {
            SkipSpace();
            if (_pos >= _text.Length)
            {
                throw Error("unexpected end");
            }

            char c = _text[_pos];
            switch (c)
            {
                case '{': return ReadObject();
                case '[': return ReadArray();
                case '"': return ReadString();
                case 't': Expect("true"); return true;
                case 'f': Expect("false"); return false;
                case 'n': Expect("null"); return null;
                default: return ReadNumber();
            }
        }

        private Dictionary<string, object> ReadObject()
        {
            var result = new Dictionary<string, object>();
            _pos++;
            SkipSpace();
            if (Peek() == '}')
            {
                _pos++;
                return result;
            }

            while (true)
            {
                SkipSpace();
                string key = ReadString();
                SkipSpace();
                Consume(':');
                result[key] = ReadValue();
                SkipSpace();
                if (Peek() == ',')
                {
                    _pos++;
                    continue;
                }

                Consume('}');
                return result;
            }
        }

        private List<object> ReadArray()
        {
            var result = new List<object>();
            _pos++;
            SkipSpace();
            if (Peek() == ']')
            {
                _pos++;
                return result;
            }

            while (true)
            {
                result.Add(ReadValue());
                SkipSpace();
                if (Peek() == ',')
                {
                    _pos++;
                    continue;
                }

                Consume(']');
                return result;
            }
        }

        private string ReadString()
        {
            Consume('"');
            var sb = new StringBuilder();
            while (true)
            {
                if (_pos >= _text.Length)
                {
                    throw Error("unterminated string");
                }

                char c = _text[_pos++];
                if (c == '"')
                {
                    return sb.ToString();
                }

                if (c != '\\')
                {
                    sb.Append(c);
                    continue;
                }

                char e = _text[_pos++];
                switch (e)
                {
                    case 'n': sb.Append('\n'); break;
                    case 't': sb.Append('\t'); break;
                    case 'r': sb.Append('\r'); break;
                    case 'b': sb.Append('\b'); break;
                    case 'f': sb.Append('\f'); break;
                    case 'u':
                        sb.Append((char)int.Parse(_text.Substring(_pos, 4), NumberStyles.HexNumber, CultureInfo.InvariantCulture));
                        _pos += 4;
                        break;
                    default: sb.Append(e); break;
                }
            }
        }

        private double ReadNumber()
        {
            int start = _pos;
            while (_pos < _text.Length && "+-0123456789.eE".IndexOf(_text[_pos]) >= 0)
            {
                _pos++;
            }

            if (_pos == start)
            {
                throw Error("unexpected character");
            }

            return double.Parse(_text.Substring(start, _pos - start), NumberStyles.Float, CultureInfo.InvariantCulture);
        }

        private void Expect(string word)
        {
            if (string.CompareOrdinal(_text, _pos, word, 0, word.Length) != 0)
            {
                throw Error("expected " + word);
            }

            _pos += word.Length;
        }

        private void Consume(char c)
        {
            if (Peek() != c)
            {
                throw Error("expected " + c);
            }

            _pos++;
        }

        private char Peek() => _pos < _text.Length ? _text[_pos] : '\0';

        private void SkipSpace()
        {
            while (_pos < _text.Length && char.IsWhiteSpace(_text[_pos]))
            {
                _pos++;
            }
        }

        private FormatException Error(string what) => new FormatException("JSON " + what + " at " + _pos);
    }
}
