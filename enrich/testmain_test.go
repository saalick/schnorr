package enrich

import (
	"os"
	"testing"

	"github.com/schnorr-sec/schnorr/db"
)

func TestMain(m *testing.M) {
	db.SuffixTestDatabase("enrich")
	os.Exit(m.Run())
}
