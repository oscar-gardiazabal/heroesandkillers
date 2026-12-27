import swal from '@/libraries/sweetalert';

export function error(error) {
  swal("Error", error, "error");
}