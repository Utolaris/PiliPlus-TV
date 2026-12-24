cd "$(dirname "$0")"
javac -cp tools/json.jar -d test Api.java Probe.java && java -cp test:tools/json.jar tv.piliplus.Probe "$@"
