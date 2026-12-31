namespace Tarrock.Tests.EditMode
{
    using System;
    using System.Collections.Generic;
    using System.IO;
    using NUnit.Framework;
    using Tarrock.Weather;

    /// <summary>The tape reads back exactly what tape.mjs wrote (the fixture's own numbers).</summary>
    [TestFixture]
    public sealed class WeatherTapeTests
    {
        [Test]
        public void Header_And_Grid_ReadBack()
        {
            WeatherTape tape = WeatherFixture.Tape();
            Dictionary<string, object> v = WeatherFixture.Vectors();
            Assert.AreEqual((int)(double)v["cells"], tape.Grid.CellCount);
            Assert.AreEqual(4, tape.Grid.Bands);
            Assert.AreEqual(3, tape.FrameCount);
            Assert.AreEqual(0.0065, tape.LapseRate, 1e-15);
            Assert.AreEqual(1.0 / 24.0, tape.StepDays, 1e-15);
            var frames = (List<object>)v["frames"];
            for (int k = 0; k < frames.Count; k++)
            {
                Assert.AreEqual((double)((Dictionary<string, object>)frames[k])["t"], tape.Frame(k).InstantDays, 0.0, "frame " + k + " time");
                Assert.IsNull(tape.Frame(k).SunStamp);
            }

            double area = 0.0;
            for (int c = 0; c < tape.Grid.CellCount; c++)
            {
                area += tape.Grid.Area(c);
                Assert.Greater(tape.Grid.NeighbourCount(c), 1, "cell " + c + " has neighbours");
            }

            Assert.AreEqual(4.0 * Math.PI, area, 1e-9, "the cells tile the sphere");
        }

        [Test]
        public void Fields_ReadBack_BitForBit()
        {
            WeatherTape tape = WeatherFixture.Tape();
            Assert.AreEqual(0, Mismatches(tape, WeatherFixture.Vectors()));
        }

        /// <summary>Non-vacuity: one changed value in the frame block is caught by the same comparison; a cut file is refused.</summary>
        [Test]
        public void Break_ACorruptedTape_IsCaught()
        {
            byte[] bytes = WeatherFixture.TapeBytes();
            Dictionary<string, object> v = WeatherFixture.Vectors();
            WeatherTape good = WeatherTape.Read(bytes);
            var readback = (Dictionary<string, object>)v["readback"];
            int cell = (int)(double)readback["cell"], frame = (int)(double)readback["frame"];

            // The fixture's frame layout: frames start at the end less three frames; field 0 of cell `cell` in `frame`.
            int frameBytes = 64 + 4 * WeatherFields.Count * good.Grid.CellCount;
            int offset = bytes.Length - (good.FrameCount - frame) * frameBytes + 64 + 4 * cell;
            var broken = (byte[])bytes.Clone();
            broken[offset + 2] ^= 0x40;
            Assert.Greater(Mismatches(WeatherTape.Read(broken), v), 0, "a changed temperature must show");
            Array.Resize(ref broken, broken.Length - 4);
            Assert.Throws<InvalidDataException>(() => WeatherTape.Read(broken));
        }

        private static int Mismatches(WeatherTape tape, Dictionary<string, object> v)
        {
            var readback = (Dictionary<string, object>)v["readback"];
            int cell = (int)(double)readback["cell"], frame = (int)(double)readback["frame"];
            var values = (List<object>)readback["values"];
            int bad = 0;
            for (int f = 0; f < WeatherFields.Count; f++)
            {
                if ((float)(double)values[f] != tape.Frame(frame)[(WeatherField)f, cell])
                {
                    bad++;
                }
            }

            return bad;
        }
    }
}
