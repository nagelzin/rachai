import java.io.*;
import java.nio.file.*;
import java.math.BigDecimal;
import java.security.*;
import java.sql.*;
import java.util.*;

/** Backup de dados tipado para o schema do projeto, sem depender do XDB ausente no Oracle Lite. */
public class RachaiData {
    static final String[] TABLES = {"USUARIOS", "GRUPOS", "GRUPO_PARTICIPANTES", "CONVITES", "DESPESAS", "DESPESA_PARTICIPANTES", "COMPROVANTES", "ACERTOS"};
    static final String MAGIC = "RACHAI_DATA_1";
    static Connection connect() throws Exception {
        Connection c = DriverManager.getConnection(System.getenv("ORACLE_URL"), "rachai", System.getenv("ORACLE_PASSWORD"));
        c.setAutoCommit(false);
        return c;
    }
    static String key(String t) { return t.equals("COMPROVANTES") ? "DESPESA_ID" : "ID"; }
    static byte[] snapshot(Connection c, OutputStream target) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        DataOutputStream out = new DataOutputStream(new DigestOutputStream(target, md));
        out.writeUTF(MAGIC);
        for (String t : TABLES) {
            out.writeUTF(t);
            try (Statement s=c.createStatement(); ResultSet r=s.executeQuery("SELECT * FROM "+t+" ORDER BY "+key(t))) {
                ResultSetMetaData m=r.getMetaData(); int n=m.getColumnCount(); out.writeInt(n); int rows=0;
                for(int i=1;i<=n;i++){out.writeUTF(m.getColumnName(i));out.writeInt(m.getColumnType(i));}
                while(r.next()) {
                    out.writeBoolean(true); rows++;
                    for(int i=1;i<=n;i++) {
                        Object v=r.getObject(i); out.writeBoolean(v!=null); if(v==null) continue;
                        switch(m.getColumnType(i)) {
                            case Types.BLOB -> { byte[] b=r.getBytes(i); out.writeInt(b.length); out.write(b); }
                            case Types.NUMERIC, Types.DECIMAL -> out.writeUTF(r.getBigDecimal(i).toPlainString());
                            case Types.DATE, Types.TIMESTAMP -> out.writeUTF(r.getTimestamp(i).toString());
                            case Types.VARCHAR, Types.NVARCHAR, Types.CHAR -> out.writeUTF(r.getString(i));
                            default -> throw new IOException("Tipo nao suportado: "+m.getColumnType(i));
                        }
                    }
                }
                out.writeBoolean(false);
                System.out.println(t+"="+rows);
            }
        }
        out.writeUTF("END"); out.flush(); return md.digest();
    }
    static void restore(Connection c, Path file) throws Exception {
        // Bloqueia todas as tabelas antes de conferir que o destino esta vazio.
        try(Statement s=c.createStatement()) {
            for(String t:TABLES) s.execute("LOCK TABLE "+t+" IN EXCLUSIVE MODE NOWAIT");
            for(String t:TABLES) try(ResultSet r=s.executeQuery("SELECT COUNT(*) FROM "+t)) {
                r.next(); if(r.getLong(1)!=0) throw new IOException("Destino nao vazio: "+t);
            }
        }
        MessageDigest source=MessageDigest.getInstance("SHA-256");
        try(DataInputStream in=new DataInputStream(new DigestInputStream(Files.newInputStream(file),source))) {
            if(!MAGIC.equals(in.readUTF())) throw new IOException("Formato de backup invalido");
            for(String t:TABLES) {
                if(!t.equals(in.readUTF())) throw new IOException("Ordem de tabelas invalida");
                int n=in.readInt(); String[] cols; int[] types;
                try(Statement s=c.createStatement();ResultSet r=s.executeQuery("SELECT * FROM "+t+" WHERE 1=0")) {
                    ResultSetMetaData m=r.getMetaData();
                    if(n!=m.getColumnCount()) throw new IOException("Schema divergente: "+t);
                    cols=new String[n];types=new int[n];
                    for(int i=0;i<n;i++) {
                        cols[i]=in.readUTF();types[i]=in.readInt();
                        if(!cols[i].equals(m.getColumnName(i+1)) || types[i]!=m.getColumnType(i+1)) throw new IOException("Coluna divergente: "+t);
                    }
                }
                String sql="INSERT INTO "+t+" ("+String.join(",",cols)+") VALUES ("+String.join(",",Collections.nCopies(n,"?"))+")";
                try(PreparedStatement p=c.prepareStatement(sql)) {
                    while(in.readBoolean()) {
                        for(int i=0;i<n;i++) {
                            if(!in.readBoolean()){p.setNull(i+1,types[i]);continue;}
                            switch(types[i]) {
                                case Types.BLOB -> {
                                    int len=in.readInt(); if(len<0 || len>5242880) throw new IOException("BLOB fora do limite");
                                    byte[] b=in.readNBytes(len); if(b.length!=len) throw new EOFException();
                                    p.setBlob(i+1,new ByteArrayInputStream(b),len);
                                }
                                case Types.NUMERIC, Types.DECIMAL -> p.setBigDecimal(i+1,new BigDecimal(in.readUTF()));
                                case Types.DATE, Types.TIMESTAMP -> p.setTimestamp(i+1,java.sql.Timestamp.valueOf(in.readUTF()));
                                case Types.VARCHAR, Types.NVARCHAR, Types.CHAR -> p.setString(i+1,in.readUTF());
                                default -> throw new IOException("Tipo nao suportado");
                            }
                        }
                        p.executeUpdate();
                    }
                }
            }
            if(!"END".equals(in.readUTF()) || in.read()!=-1) throw new IOException("Fim de arquivo invalido");
        }
        byte[] actual=snapshot(c,OutputStream.nullOutputStream());
        if(!MessageDigest.isEqual(source.digest(),actual)) throw new IOException("Verificacao integral dos dados falhou; rollback");
        c.commit();
        try(Statement s=c.createStatement()) {
            for(String t:TABLES) if(!t.equals("COMPROVANTES"))
                s.execute("ALTER TABLE "+t+" MODIFY (ID GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE))");
        }
        System.out.println("RESTORE_VERIFIED_SHA256="+HexFormat.of().formatHex(actual));
    }
    public static void main(String[] args) throws Exception {
        if(args.length!=2 || !(args[0].equals("export") || args[0].equals("import"))) throw new IllegalArgumentException("Uso: export|import arquivo");
        Path file=Path.of(args[1]);
        try(Connection c=connect()) {
            try {
                if(args[0].equals("export")) {
                    try(Statement s=c.createStatement()){s.execute("SET TRANSACTION READ ONLY");}
                    try(OutputStream out=Files.newOutputStream(file,StandardOpenOption.CREATE_NEW)) {
                        System.out.println("BACKUP_SHA256="+HexFormat.of().formatHex(snapshot(c,out)));
                    }
                    c.rollback();
                } else restore(c,file);
            } catch(Exception e){c.rollback();throw e;}
        }
    }
}
