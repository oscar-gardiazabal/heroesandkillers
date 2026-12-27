export default function (message: string | Error, optionalParams = {}) {
  console.log(message, optionalParams);
}

export async function silentReport(e: string | Error, args?: any) {
  console.log(e, args);
}