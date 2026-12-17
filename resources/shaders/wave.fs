#version 100
precision mediump float;

varying vec2 fragTexCoord;
varying vec4 fragColor;

uniform sampler2D texture0;
uniform vec4 colDiffuse;
uniform float time;

void main() {
    vec2 uv = fragTexCoord;
    uv.y += sin(uv.x * 10.0 + time * 3.0) * 0.03;
    uv.x += sin(uv.y * 10.0 + time * 2.0) * 0.02;
    vec4 texelColor = texture2D(texture0, uv);
    gl_FragColor = texelColor * colDiffuse * fragColor;
}