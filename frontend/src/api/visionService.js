import axios from 'axios';

const client = axios.create({ baseURL: '' });

export const pingServer     = ()                      => client.get('/health');
export const scanVideoFrame = (dataURL)               => client.post('/predict/frame', { frame: dataURL });

export const scanImage = (file, withGradcam = false) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('gradcam', withGradcam ? 'true' : 'false');
    return client.post('/predict/image', fd);
};