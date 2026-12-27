import axios from "axios";

axios.interceptors.response.use(function (response) {
  return response;
}, function (error) {
  if (error.response) {
    console.log(error.response.data, error.response.status, error.response.statusText);
  }
  return Promise.reject(error);
});

export default axios;