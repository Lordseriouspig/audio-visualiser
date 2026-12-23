const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const visualiser = document.getElementById("visualiser"); // the tag we draw our visualizer to
const visualiser_ctx = visualiser.getContext("2d"); // allows us to draw to the canvas
const waterfall = document.getElementById("waterfall");
const waterfall_ctx = waterfall.getContext("2d");
const resolution = document.getElementById("resolution");
const smoothing = document.getElementById("smoothing");
const resolution_label = document.getElementById("resolution-label");
const smoothing_label = document.getElementById("smoothing-label");

file.onchange = () => { // makes the function run whenever you upload a file
    if (!file.files.length) return; // only run if a file was selected

    audio.src = URL.createObjectURL(file.files[0]); // turn your audio into usable data for your script
};

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data

audio.onplay = () => { // upon playing the song
    document.title = "Audio Visualiser - " + file.files[0].name;
    if (!audioCtx) { // make sure everything is only initialized once
        audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

        const source = audioCtx.createMediaElementSource(audio); // audio source
        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer); // connect analyzer to the audio
        analyzer.connect(audioCtx.destination); // send to your speakers

        analyzer.fftSize = 2 ** resolution.value; // scary fast fourier transform, the math that lets this happen
        analyzer.smoothingTimeConstant = smoothing.value;

        data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!

        draw();
    }

    audioCtx.resume();
};

audio.onpause = () => {
    document.title = "Audio Visualiser"
}

resolution.oninput = () => { // update the resolution of the graph if the slider is changed
    resolution_label.textContent = "The number of bars. Currently: " + 2 ** resolution.value / 2;
    analyzer.fftSize = 2 ** resolution.value;
    data = new Uint8Array(analyzer.frequencyBinCount);
};

smoothing.oninput = () => { // same as above but with smoothing
    smoothing_label.textContent = "How much to smooth the graph. Currently: " + smoothing.value;
    analyzer.smoothingTimeConstant = smoothing.value;
}

function draw() { // define a function called 'draw'
    analyzer.getByteFrequencyData(data);

    visualiser_ctx.clearRect(0, 0, visualiser.width, visualiser.height); // clear any other rectangles

    const barWidth = visualiser.width / data.length; // define a bar width

    const gradient = visualiser_ctx.createLinearGradient(
        0, 0,
        0, visualiser.height,
    );

    for (let i = 0; i <= 240; i += 10) {
        gradient.addColorStop(i / 240, `hsl(${i}, 80%, 50%)`);
    }

    visualiser_ctx.fillStyle = gradient;

    for (let i = 0; i < data.length; i++) { // loop through all frequencies in our data
        const height = data[i];

        visualiser_ctx.fillRect(
            i * barWidth,
            visualiser.height - height,
            barWidth,
            height
        ); // create one bar!
    }

    // now do waterfall
    waterfall_ctx.putImageData(waterfall_ctx.getImageData( // move old frame
        1, 0,
        waterfall.width - 1,
        waterfall.height
    ),0,0);

    const columnWidth = 1;
    const binHeight = waterfall.height / data.length;

    for (let i = 0; i < data.length; i++) { // now new frame
        const volume = data[i];

        waterfall_ctx.fillStyle = getColor(volume)

        const y = waterfall.height - (i + 1) * binHeight;

        waterfall_ctx.fillRect(
            waterfall.width - columnWidth,
            y,
            columnWidth,
            Math.ceil(binHeight)
        );
    }

    requestAnimationFrame(draw);
}

const colors = [
    [0,   [0, 0, 4]],
    [64,  [40, 11, 84]],
    [128, [147, 38, 103]],
    [192, [221, 81, 58]],
    [255, [252, 255, 164]]
];

function getColor(value) {
    for (let i = 0; i < colors.length - 1; i++) {
        const [start, startColor] = colors[i];
        const [end, endColor] = colors[i + 1];

        if (value >= start && value <= end) {
            const t = (value - start) / (end - start);

            const r = Math.round(startColor[0] + (endColor[0] - startColor[0]) * t);
            const g = Math.round(startColor[1] + (endColor[1] - startColor[1]) * t);
            const b = Math.round(startColor[2] + (endColor[2] - startColor[2]) * t);

            return `rgb(${r}, ${g}, ${b})`;
        }
    }

    return "rgb(252, 255, 164)";
}